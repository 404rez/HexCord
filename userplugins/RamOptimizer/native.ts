// SPDX-License-Identifier: GPL-3.0-or-later
import { RendererSettings } from "../../main/settings";
import type { IpcMainInvokeEvent } from "electron";
function owner(event:IpcMainInvokeEvent,cleanup=false){
    const frame=event.senderFrame;
    if(!frame||event.sender.isDestroyed()||event.sender.mainFrame!==frame||
        !["https://discord.com","https://canary.discord.com","https://ptb.discord.com"].includes(new URL(frame.url).origin))
        throw Error("Discord main frame required");
    if(!cleanup&&!RendererSettings.store.plugins?.RamOptimizer?.enabled) throw Error("Plugin disabled");
    return event.sender;
}
import { app } from "electron";
import { freemem, totalmem } from "node:os";
export function snapshot(event:IpcMainInvokeEvent){
    owner(event);
    const used=app.getAppMetrics().reduce((sum,m)=>sum+m.memory.workingSetSize,0);
    return {used:Math.round(used/1024),free:Math.round(100*freemem()/totalmem())};
}
let last=0;
export function release(event:IpcMainInvokeEvent,manual:boolean,minimum:number,free:number){
    const sender=owner(event);
    if(!manual){
        const m=snapshot(event);
        if(sender.isFocused()||m.used<minimum||m.free>free||Date.now()-last<300000)return;
    }
    sender.send("hexcord-release-memory");
    last=Date.now();
}
