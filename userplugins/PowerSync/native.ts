/*
 * Vencord, a Discord client mod
 * Copyright (c) 2026 Vendicated and contributors
 * SPDX-License-Identifier: GPL-3.0-or-later
 */
// HexCord adaptation of TestCord src/testcordplugins/PowerSync/index.tsx
import type { IpcMainInvokeEvent } from "electron";
import { RendererSettings } from "../../main/settings";

function check(event: IpcMainInvokeEvent, requireEnabled = true) {
    const { sender, senderFrame } = event;
    if (sender.isDestroyed() || !senderFrame || senderFrame !== sender.mainFrame ||
        !["https://discord.com", "https://canary.discord.com", "https://ptb.discord.com"].includes(new URL(senderFrame.url).origin))
        throw Error("Expected Discord main frame");
    if (requireEnabled && !RendererSettings.store.plugins?.PowerSync?.enabled) throw Error("Plugin disabled");
    return sender;
}
import { execFile } from "node:child_process";
import { promisify } from "node:util";
const run = promisify(execFile);
const plans = new Map([
    ["high", "8c5e7fda-e8bf-4a96-9a85-a6e23a8c635c"],
    ["balanced", "381b4222-f694-41f0-9685-ff5bb260df2e"],
    ["saving", "a1841308-3541-4fab-bc81-f71556f20b4a"]
]);
let prior: string | undefined, applied: string | undefined;
let queue = Promise.resolve();
const power = (...args: string[]) => run("C:\\Windows\\System32\\powercfg.exe", args, { windowsHide: true, timeout: 5000 });
async function apply(target?: string) {
    if (!target && !prior) return;
    const { stdout } = await power("/getactivescheme");
    const current = stdout.toLowerCase().match(/\b[\da-f]{8}-(?:[\da-f]{4}-){3}[\da-f]{12}\b/)?.[0];
    if (!current) throw Error("No current plan");
    if (applied && current !== applied) { prior = applied = undefined; return; }
    if (target === current) return;
    await power("/setactive", target ?? prior!);
    if (target) { prior ??= current; applied = target; }
    else prior = applied = undefined;
}
let owner: Electron.WebContents | undefined;
function detach() {
    owner?.removeListener("destroyed", release);
    owner?.removeListener("render-process-gone", release);
    owner?.removeListener("did-start-navigation", navigating);
    owner = undefined;
}
function navigating(event:Electron.WebContentsDidStartNavigationEventParams){
    if(event.isMainFrame && !event.isSameDocument) release();
}
function release() {
    detach();
    queue = queue.catch(() => undefined).then(() => apply()).catch(error => console.warn("[PowerSync] Check power plan", error));
}
export function sync(event: IpcMainInvokeEvent, plan: string) {
    const sender = check(event, plan !== "restore");
    if (process.platform !== "win32" || (plan !== "restore" && !plans.has(plan))) throw Error("Unsupported power profile");
    if (owner && owner !== sender) throw Error("Already in use");
    if (plan === "restore") detach();
    else if (!owner) {
        owner = sender;
        owner.once("destroyed", release);
        owner.once("render-process-gone", release);
        owner.on("did-start-navigation", navigating);
    }
    queue = queue.catch(() => undefined).then(() => apply(plans.get(plan)));
    return queue;
}
