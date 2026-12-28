// HexCord adaptation of Kittycord · src/kittycordplugins/supportKittycord/index.tsx
/*
 * Copyright (c) 2025 Vendicated and contributors
 * SPDX-License-Identifier: GPL-3.0-or-later
 */
import definePlugin from "@utils/types";
import { Button } from "@components/Button";
import { useState, useEffect, UserStore, useStateFromStores, StreamerModeStore } from "@webpack/common";
const host="https://kittycord-analytics.hell-bullet-hb.workers.dev";
let active=false;
let job:AbortController|undefined;
function clear(){job?.abort();job=undefined;}
export async function lookup(id:string,signal:AbortSignal){
    if (!active||!/^\d{17,20}$/.test(id)||id!==UserStore.getCurrentUser()?.id||StreamerModeStore.enabled) throw Error();
    const response=await fetch(host+"/supporter?id="+id,{credentials:"omit",redirect:"error",referrerPolicy:"no-referrer",
        signal:AbortSignal.any([signal,AbortSignal.timeout(12000)])});
    if(!response.ok) throw Error();
    const status=await response.json();
    if(typeof status?.supporter!=="boolean") throw Error();
    const since=typeof status.since==="number"&&Number.isFinite(new Date(status.since).getTime())?new Date(status.since).toLocaleDateString():"";
    return status.supporter?"Supporter"+(since?" since "+since:""):"No supporter status reported.";
}
function Panel(){
    const id=useStateFromStores([UserStore,StreamerModeStore],()=>StreamerModeStore.enabled?undefined:UserStore.getCurrentUser()?.id);
    const [text,set]=useState("");
    useEffect(()=>{set("");return clear;},[id]);
    async function check(){
        if(!active||!id)return set("Enable the plugin outside streamer mode first.");
        if(!confirm("Send your current Discord user ID to Kittycord to check supporter status once?"))return;
        clear();
        const request=job=new AbortController();
        try{
            if(!IS_WEB&&!await VencordNative.csp.isDomainAllowed(host,["connect-src"])){
                if(request.signal.aborted)return;
                const res=await VencordNative.csp.requestAddOverride(host,["connect-src"],"SupportKittycord");
                return set(res==="ok"?"Restart Discord before checking.":"Permission not granted.");
            }
            if(request.signal.aborted)return;
            set("Checking…");
            const result=await lookup(id,request.signal);
            if(!request.signal.aborted&&id===UserStore.getCurrentUser()?.id)set(result);
        }catch{if(!request.signal.aborted)set("Supporter service unavailable.");}
    }
    return <><p>Kittycord lists a supporter badge and golden avatar decorations. This lookup cannot grant perks.</p>
        <Button disabled={!id} onClick={check}>Check my supporter status</Button><p role="status">{id?text:""}</p></>;
}

export default definePlugin({
    name: "SupportKittycord",
    description: "Review Kittycord supporter perks and check your own supporter status with a one-time request.",
    authors: [{ name: "Kittycord", id: 0n }, { name: "HexCord", id: 0n }],
    tags: ["Utility"],
    settingsAboutComponent:Panel,
    start(){active=true;},
    stop(){active=false;clear();},
    flux:{LOGOUT:clear}
});
