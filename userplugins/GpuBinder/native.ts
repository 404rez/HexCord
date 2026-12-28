/*
 * Endcord, a Discord client mod
 * Copyright (c) 2026 Vendicated and contributors
 * SPDX-License-Identifier: GPL-3.0-or-later
 */
// HexCord adaptation of Endcord src/plugins/gpuBinder/index.ts
import type { IpcMainInvokeEvent } from "electron";
import { RendererSettings } from "../../main/settings";

function check(event: IpcMainInvokeEvent, requireEnabled = true) {
    const { sender, senderFrame } = event;
    if (sender.isDestroyed() || !senderFrame || senderFrame !== sender.mainFrame ||
        !["https://discord.com", "https://canary.discord.com", "https://ptb.discord.com"].includes(new URL(senderFrame.url).origin))
        throw Error("Expected Discord main frame");
    if (requireEnabled && !RendererSettings.store.plugins?.GpuBinder?.enabled) throw Error("Plugin disabled");
    return sender;
}
import { execFile } from "node:child_process";
import { promisify } from "node:util";
import { basename } from "node:path";
import { NativeSettings } from "../../main/settings";
const run = promisify(execFile);
const key = "HKCU\\Software\\Microsoft\\DirectX\\UserGpuPreferences";
const reg = (action: string, ...args: string[]) => run("C:\\Windows\\System32\\reg.exe", [action, key, ...args], { windowsHide: true, timeout: 5000 });
let queue: Promise<boolean> = Promise.resolve(false);
async function update(value: number) {
    const path = process.execPath;
    const settings = NativeSettings.store.plugins.GpuBinder ??= {};
    const previous = settings.hcGpuOwned?.[path];
    if (!value && !previous) return false;
    const { stdout } = await reg("query");
    const row = stdout.split(/\r?\n/).find(line => line.trimStart().toLowerCase().startsWith(path.toLowerCase()));
    const current = row?.trim().split(/\s+REG_SZ\s+/)[1];
    if (row && (!previous || current !== previous)) throw Error("Existing preference");
    const next = "GpuPreference=" + value + ";";
    if (value && current === next) return false;
    if (value) await reg("add", "/v", path, "/t", "REG_SZ", "/d", next, "/f");
    else if (row) await reg("delete", "/v", path, "/f");
    settings.hcGpuOwned = { ...settings.hcGpuOwned, [path]: value ? next : undefined };
    return true;
}
export function setPreference(event: IpcMainInvokeEvent, value: number) {
    check(event, value !== 0);
    if (process.platform !== "win32" || !/^Discord(?:Canary|PTB)?\.exe$/i.test(basename(process.execPath)) ||
        ![0, 1, 2].includes(value) || !/^[\x20-\x7E]+$/.test(process.execPath)) throw Error("Unsupported GPU preference");
    queue = queue.catch(() => false).then(() => update(value));
    return queue;
}
