// HexCord adaptation of nightcord · src/nightcordplugins/nightcordOfficialDM/index.tsx
/*
 * Nightcord, a Discord client mod
 * Copyright (c) 2026 Vendicated and contributors
 * SPDX-License-Identifier: GPL-3.0-or-later
 */
import definePlugin, { OptionType } from "@utils/types";
import { definePluginSettings } from "@api/Settings";
import { Button } from "@components/Button";
import { isPluginEnabled } from "@api/PluginManager";
import { showToast, useState } from "@webpack/common";
let active=false;
let request:AbortController|undefined;
const host="https://social.nightcord.st";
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
const settings=definePluginSettings({
    latest:{type:OptionType.CUSTOM,default:""},
    local:{type:OptionType.BOOLEAN,default:true,description:"Only display posts from the Nightcord community server"}
});
type Post={id:string;account:{acct:string};content:string;created_at:string;sensitive?:boolean;spoiler_text?:string};
export function textOnly(value:string){
    return value.replace(/<\/p>|<br\s*\/?>/gi,"\n").replace(/<[^>]*>/g,"").replaceAll("&amp;","&").replaceAll("&lt;","<").replaceAll("&gt;",">").trim().slice(0,4000);
}
function Panel(){
    const [rows,set]=useState<Post[]>([]);
    const [status,report]=useState("");
    const [last,mark]=useState(settings.store.latest);
    async function refresh(){
        try{
            const data=await read("/api/v1/timelines/public?limit=20"+(settings.store.local?"&local=true":""),"NightcordOfficialDM");
            if(!data)return;
            set(data.filter((p:Post)=>typeof p?.id==="string"&&/^\d{1,24}$/.test(p.id)&&typeof p.content==="string"&&typeof p.account?.acct==="string"&&!p.sensitive).slice(0,20));
            report("Nightcord public posts");
        }catch{report("Nightcord public timeline unavailable.");}
    }
    return <><p>Community posts from social.nightcord.st. These are not Discord system messages.</p>
        <Button onClick={refresh}>Refresh inbox</Button>
        <Button disabled={!rows.length} onClick={()=>{settings.store.latest=rows[0].id;mark(rows[0].id);}}>Mark read</Button>
        <p role="status">{status}</p><div style={{maxHeight:360,overflow:"auto"}}>{rows.map(p=>
            <details key={p.id}><summary>{BigInt(p.id)>BigInt(last||"0")?"New · ":""}{p.account.acct} · {new Date(p.created_at).toLocaleDateString()}</summary>
            <p style={{whiteSpace:"pre-wrap",overflowWrap:"anywhere"}}>{textOnly(p.content)}</p></details>)}</div></>;
}

export default definePlugin({
    name: "NightcordOfficialDM",
    description: "Read Nightcord's public community feed in a separate inbox with local read tracking.",
    authors: [{ name: "Nightcord", id: 0n }, { name: "HexCord", id: 0n }],
    tags: ["Utility"],
    settings,start(){active=true;},stop(){active=false;request?.abort();},
    settingsAboutComponent: () => isPluginEnabled("NightcordOfficialDM") ? <Panel/> : <p>Enable NightcordOfficialDM to use these controls.</p>
});
