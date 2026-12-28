// SPDX-License-Identifier: GPL-3.0-or-later
import { RendererSettings } from "../../main/settings";
import type { IpcMainInvokeEvent } from "electron";
const trusted = new Set(["https://discord.com","https://canary.discord.com","https://ptb.discord.com"]);
function owner(event:IpcMainInvokeEvent) {
    if(event.sender.isDestroyed() || !event.senderFrame || event.senderFrame!==event.sender.mainFrame ||
        !trusted.has(new URL(event.senderFrame.url).origin)) throw Error("Expected the Discord main frame");
    return event.sender;
}
export function size(event:IpcMainInvokeEvent){if (!RendererSettings.store.plugins?.CacheResetButton?.enabled) throw Error("Plugin disabled");return owner(event).session.getCacheSize();}
export async function clear(event:IpcMainInvokeEvent){
    if (!RendererSettings.store.plugins?.CacheResetButton?.enabled) throw Error("Plugin disabled");
    const session=owner(event).session;
    await session.clearCache();
    return session.getCacheSize();
}
