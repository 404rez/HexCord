/*
 * Vencord, a Discord client mod
 * Copyright (c) 2026 Vendicated and contributors
 * SPDX-License-Identifier: GPL-3.0-or-later
 */
// HexCord adaptation of TestCord src/testcordplugins/TaskbarStatus/index.tsx
import type { IpcMainInvokeEvent } from "electron";
import { RendererSettings } from "../../main/settings";

function check(event: IpcMainInvokeEvent, requireEnabled = true) {
    const { sender, senderFrame } = event;
    if (sender.isDestroyed() || !senderFrame || senderFrame !== sender.mainFrame ||
        !["https://discord.com", "https://canary.discord.com", "https://ptb.discord.com"].includes(new URL(senderFrame.url).origin))
        throw Error("Expected Discord main frame");
    if (requireEnabled && !RendererSettings.store.plugins?.TaskbarStatus?.enabled) throw Error("Plugin disabled");
    return sender;
}
import { BrowserWindow, nativeImage } from "electron";
const snapshots = new WeakMap<BrowserWindow, Electron.ThumbarButton[]>();
const tasks = new Map<number, () => void>();
export function clear(event: IpcMainInvokeEvent) { tasks.get(check(event, false).id)?.(); }
function icon(r: number, g: number, b: number) {
    const pixels = Buffer.alloc(1024);
    for (let i = 0; i < 256; i++)
        if (Math.hypot(i % 16 - 7.5, (i >> 4) - 7.5) <= 7) pixels.set([b, g, r, 255], i * 4);
    return nativeImage.createFromBitmap(pixels, { width: 16, height: 16 });
}
export async function next(event: IpcMainInvokeEvent) {
    const sender = check(event);
    const win = BrowserWindow.fromWebContents(sender);
    if (!win || process.platform !== "win32") throw Error("Requires Windows");
    clear(event);
    return new Promise<string | null>((resolve, reject) => {
        const original = win.setThumbarButtons;
        let existing: Electron.ThumbarButton[] = [];
        function finish(value: string | null) {
            if (tasks.get(sender.id) !== cancel) return;
            tasks.delete(sender.id);
            sender.removeListener("destroyed", cancel);
            sender.removeListener("did-start-navigation", navigating);
            if (win!.setThumbarButtons === merge) {
                win!.setThumbarButtons = original;
                if (!win!.isDestroyed()) original.call(win, existing);
            }
            resolve(value);
        }
        function navigating(event:Electron.WebContentsDidStartNavigationEventParams){
            if(event.isMainFrame && !event.isSameDocument) cancel();
        }
        function cancel() { finish(null); }
        const controls = [
            { tooltip: "Online", icon: icon(48, 170, 95), click: () => finish("online") },
            { tooltip: "Idle", icon: icon(230, 170, 50), click: () => finish("idle") },
            { tooltip: "Do Not Disturb", icon: icon(220, 60, 75), click: () => finish("dnd") },
            { tooltip: "Invisible", icon: icon(135, 140, 155), click: () => finish("invisible") }
        ];
        function merge(buttons: Electron.ThumbarButton[]) {
            existing = buttons;
            snapshots.set(win!, buttons);
            return original.call(win, [...buttons, ...controls].slice(0, 7));
        }
        tasks.set(sender.id, cancel);
        sender.once("destroyed", cancel);
        sender.on("did-start-navigation", navigating);
        win.setThumbarButtons = merge;
        try {
            if (!merge(snapshots.get(win) ?? [])) throw Error("Taskbar unavailable");
        } catch (error) {
            reject(error);
            cancel();
        }
    });
}
