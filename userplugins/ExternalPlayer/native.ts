/*
 * Vencord, a Discord client mod
 * Copyright (c) 2026 Vendicated and contributors
 * SPDX-License-Identifier: GPL-3.0-or-later
 */
// HexCord adaptation of Kittycord src/equicordplugins/externalPlayer.desktop/index.tsx
import type { IpcMainInvokeEvent } from "electron";
import { RendererSettings } from "../../main/settings";

function check(event: IpcMainInvokeEvent, requireEnabled = true) {
    const { sender, senderFrame } = event;
    if (sender.isDestroyed() || !senderFrame || senderFrame !== sender.mainFrame ||
        !["https://discord.com", "https://canary.discord.com", "https://ptb.discord.com"].includes(new URL(senderFrame.url).origin))
        throw Error("Expected Discord main frame");
    if (requireEnabled && !RendererSettings.store.plugins?.ExternalPlayer?.enabled) throw Error("Plugin disabled");
    return sender;
}
import { spawn } from "node:child_process";
import { existsSync } from "node:fs";
import { valid } from "./url";
export async function play(event: IpcMainInvokeEvent, url: string, player:string, loop: boolean) {
    check(event);
    if (!valid(url)||!["vlc","mpv"].includes(player)) throw Error("Invalid attachment");
    const paths = player==="vlc"?
        (process.platform==="win32"?["C:\\Program Files\\VideoLAN\\VLC\\vlc.exe","C:\\Program Files (x86)\\VideoLAN\\VLC\\vlc.exe"]:
            process.platform==="darwin"?["/Applications/VLC.app/Contents/MacOS/VLC"]:["/usr/bin/vlc","/usr/local/bin/vlc"]):
        process.platform === "win32" ? ["C:\\Program Files\\mpv\\mpv.exe"] :
        process.platform === "darwin" ? ["/Applications/mpv.app/Contents/MacOS/mpv"] : ["/usr/bin/mpv", "/usr/local/bin/mpv"];
    const exe = paths.find(p => existsSync(p));
    if (!exe) throw Error("Player unavailable");
    return new Promise<void>((resolve, reject) => {
        const child = spawn(exe, player==="vlc"?["--ignore-config","--no-media-library","--no-metadata-network-access",loop===true?"--repeat":"--no-repeat","--",new URL(url).href]:["--no-config", "--load-scripts=no", "--ytdl=no", "--access-references=no",
            "--loop-file=" + (loop === true ? "inf" : "no"), "--", new URL(url).href], { stdio: "ignore", detached: true, windowsHide: true });
        child.once("error", () => reject(Error("Player failed")));
        child.once("spawn", () => { child.unref(); resolve(); });
    });
}
