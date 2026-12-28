// SPDX-License-Identifier: GPL-3.0-or-later
// HexCord desktop adapter for the official SoundCloud widget.
import { RendererSettings } from "@main/settings";
import { BrowserWindow, IpcMainInvokeEvent, session } from "electron";
import { randomUUID } from "node:crypto";
import { publicLink } from "./link";

const windows = new Map<number, BrowserWindow>();
const links = new WeakMap<BrowserWindow, string>();
export function audible(event: IpcMainInvokeEvent) {
    const win = windows.get(owner(event).id);
    const plugins = RendererSettings.store.plugins;
    if (!plugins?.SoundCordPlayer?.enabled || !plugins?.SoundcloudRichPresence?.enabled || plugins?.SoundcloudRPC?.enabled ||
        !win || win.isDestroyed() || win.webContents.isDestroyed() || win.webContents.isAudioMuted() ||
        !win.webContents.isCurrentlyAudible()) return null;
    return links.get(win) ?? null;
}
function owner(event: IpcMainInvokeEvent) {
    const { sender, senderFrame } = event;
    if (sender.isDestroyed() || !senderFrame || senderFrame !== sender.mainFrame ||
        !["https://canary.discord.com", "https://discord.com", "https://ptb.discord.com"].includes(new URL(senderFrame.url).origin))
        throw Error("Expected Discord main frame");
    return sender;
}

export function close(event: IpcMainInvokeEvent) {
    const window = windows.get(owner(event).id);
    if (window && !window.isDestroyed()) window.destroy();
}

export async function openTrack(event: IpcMainInvokeEvent, input: string) {
    const source = owner(event);
    if (!RendererSettings.store.plugins?.SoundCordPlayer?.enabled) throw Error("Disabled");
    const link = publicLink(input);
    if (!link) throw Error("Expected a public track or set");
    const widget = new URL("https://w.soundcloud.com/player/");
    widget.searchParams.set("url", link);
    widget.searchParams.set("auto_play", "false");
    widget.searchParams.set("show_comments", "false");
    close(event);
    const temp = session.fromPartition("hc-sound-" + randomUUID(), { cache: false });
    temp.setPermissionCheckHandler(() => false);
    temp.setPermissionRequestHandler((_c, _p, answer) => answer(false));
    temp.on("will-download", e => e.preventDefault());
    temp.webRequest.onBeforeRequest((request, done) => {
        const allowed = request.resourceType === "mainFrame" ? request.url === widget.href : request.url.startsWith("https://");
        done({ cancel: !allowed });
    });
    const win = new BrowserWindow({
        width: 560, height: link.includes("/sets/") ? 480 : 240, alwaysOnTop: true, show: false, autoHideMenuBar: true,
        webPreferences: { session: temp, sandbox: true, nodeIntegration: false, contextIsolation: true, webSecurity: true }
    });
    const id = source.id;
    windows.set(id, win);
    links.set(win, link);
    win.webContents.setWindowOpenHandler(() => ({ action: "deny" }));
    win.webContents.on("will-navigate", e => e.preventDefault());
    const dispose = () => { if (!win.isDestroyed()) win.destroy(); };
    function navigation(e: Electron.WebContentsDidStartNavigationEventParams) {
        if (e.isMainFrame && !e.isSameDocument) dispose();
    }
    source.once("destroyed", dispose);
    source.once("render-process-gone", dispose);
    source.on("did-start-navigation", navigation);
    win.once("closed", () => {
        source.removeListener("destroyed", dispose);
        source.removeListener("render-process-gone", dispose);
        source.removeListener("did-start-navigation", navigation);
        if (windows.get(id) === win) windows.delete(id);
        temp.webRequest.onBeforeRequest(null);
        void temp.clearStorageData().catch(() => console.warn("Unable to clear temporary player storage"));
    });
    try {
        await win.loadURL(widget.href);
        if (!win.isDestroyed()) win.show();
    } catch {
        if (win.isDestroyed()) return;
        dispose();
        throw Error("Widget unavailable");
    }
}
