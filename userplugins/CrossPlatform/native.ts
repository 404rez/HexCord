// SPDX-License-Identifier: GPL-3.0-or-later
import { RendererSettings } from "@main/settings";
import type { IpcMainInvokeEvent } from "electron";
const jobs=new Map<number,AbortController>();
function owner(event:IpcMainInvokeEvent){
    if(event.sender.isDestroyed()||!event.senderFrame||event.senderFrame!==event.sender.mainFrame||
        !["https://discord.com","https://canary.discord.com","https://ptb.discord.com"].includes(new URL(event.senderFrame.url).origin))
        throw Error("Expected main frame");
    return event.sender.id;
}
export function cancel(event:IpcMainInvokeEvent){
    const id=owner(event);
    jobs.get(id)?.abort();jobs.delete(id);
}
export async function check(event:IpcMainInvokeEvent,steam:boolean,id:string,key:string){
    const sender=owner(event);
    if(!RendererSettings.store.plugins?.CrossPlatform?.enabled||typeof steam!=="boolean"||
        typeof id!=="string"||typeof key!=="string"||!/^[a-zA-Z0-9_-]{16,128}$/.test(key)||
        !(steam?/^\d{17}$/.test(id):/^[a-fA-F0-9]{32}$/.test(id.replaceAll("-",""))&&id.length<=36))
        throw Error("Invalid lookup");
    cancel(event);
    const job=new AbortController();
    jobs.set(sender,job);
    const url=steam?"https://api.steampowered.com/ISteamUser/GetPlayerSummaries/v0002/?steamids="+id:
        "https://api.hypixel.net/v2/status?uuid="+id.replaceAll("-","");
    try{
        const res=await fetch(url,{headers:{[steam?"x-webapi-key":"API-Key"]:key},redirect:"error",
            signal:AbortSignal.any([job.signal,AbortSignal.timeout(10000)])});
        if(!res.ok)throw Error();
        const data=await res.json();
        if(steam){
            const player=data?.response?.players?.find((p:{steamid:string})=>p.steamid===id);
            if(!player)throw Error();
            return String(player.gameextrainfo||"No public game").slice(0,120);
        }
        if(!data?.success||!data.session)throw Error();
        return data.session.online?[data.session.gameType,data.session.mode].filter(Boolean).join(" · ").slice(0,120)||"Online":"Offline";
    }catch{throw Error("Platform unavailable");}
    finally{if(jobs.get(sender)===job)jobs.delete(sender);}
}
