// SPDX-License-Identifier: GPL-3.0-or-later
import { RendererSettings } from "../../main/settings";
import type { IpcMainInvokeEvent } from "electron";
function owner(event:IpcMainInvokeEvent,cleanup=false){
    const frame=event.senderFrame;
    if(!frame||event.sender.isDestroyed()||event.sender.mainFrame!==frame||
        !["https://discord.com","https://canary.discord.com","https://ptb.discord.com"].includes(new URL(frame.url).origin))
        throw Error("Discord main frame required");
    if(!cleanup&&!RendererSettings.store.plugins?.DiscordCleaner?.enabled) throw Error("Plugin disabled");
    return event.sender;
}
export async function clean(event:IpcMainInvokeEvent,http:boolean){
    const session=owner(event).session;
    await session.clearCodeCaches({});
    if(http===true&&RendererSettings.store.plugins?.DiscordCleaner?.http)await session.clearCache();
}
