// HexCord adaptation of Kittycord · src/kittycordplugins/kittyInvites/index.tsx
/*
 * Kittycord, a Discord client mod
 * Copyright (c) 2025 Vendicated and contributors
 * SPDX-License-Identifier: GPL-3.0-or-later
 */
import definePlugin from "@utils/types";
import { Button } from "@components/Button";
import { isPluginEnabled } from "@api/PluginManager";
import { showToast, useState } from "@webpack/common";
let active=false;
let request:AbortController|undefined;
const host="https://kittycord-analytics.hell-bullet-hb.workers.dev";
async function read(path:string,name:string){
    if(!active)return;
    if(!IS_WEB&&!await VencordNative.csp.isDomainAllowed(host,["connect-src"])){
        if(!active)return;
        const result=await VencordNative.csp.requestAddOverride(host,["connect-src"],name);
        showToast({text:result==="ok"?"Restart Discord to apply permission.":"Domain permission not granted."});
        return;
    }
    if(!active)return;
    request?.abort();
    const job=request=new AbortController();
    const res=await fetch(host+path,{credentials:"omit",referrerPolicy:"no-referrer",redirect:"error",
        signal:AbortSignal.any([job.signal,AbortSignal.timeout(12000)])});
    if(!res.ok)throw Error();
    const data=await res.json();
    if(!job.signal.aborted)return data;
}
import { UserStore } from "@webpack/common";
type Row={id:string;n:number};
export function ranking(rows:Row[]){
    return rows.filter(r=>typeof r?.id==="string"&&/^\d{15,22}$/.test(r.id)&&Number.isSafeInteger(r.n)&&r.n>=0)
        .sort((a,b)=>b.n-a.n).slice(0,100);
}
function Panel(){
    const [rows,set]=useState<Row[]>([]);
    const [status,report]=useState("");
    const [query,filter]=useState("");
    async function refresh(month:boolean){
        try{
            const data=await read("/invites/leaderboard?limit=100"+(month?"&season=current":""),"KittyInvites");
            if(!data)return;
            set(ranking(data.leaderboard));
            report(month?"Current season":"All time");
        }catch{report("Kittycord leaderboard unavailable.");set([]);}
    }
    return <><p>Fetches a public list from Kittycord. No referral claims or account registration.</p>
        <Button onClick={()=>refresh(true)}>This season</Button><Button onClick={()=>refresh(false)}>All time</Button>
        <p role="status">{status}</p>
        <input aria-label="Filter ranked users" value={query} onChange={e=>filter(e.currentTarget.value)}/>
        <div style={{maxHeight:320,overflow:"auto"}}>{rows.map((row,i)=>{
            const username=UserStore.getUser(row.id)?.username??row.id;
            return (username+" "+row.id).toLowerCase().includes(query.toLowerCase())?
                <p key={row.id}>{i+1}. {username} · {row.n} invites</p>:null;
        })}</div></>;
}

export default definePlugin({
    name: "KittyInvites",
    description: "Browse Kittycord's public monthly and all-time invitation rankings without linking your account.",
    authors: [{ name: "Kittycord", id: 0n }, { name: "HexCord", id: 0n }],
    tags: ["Utility"],
    start(){active=true;},stop(){active=false;request?.abort();},
    settingsAboutComponent: () => isPluginEnabled("KittyInvites") ? <Panel/> : <p>Enable KittyInvites to use these controls.</p>
});
