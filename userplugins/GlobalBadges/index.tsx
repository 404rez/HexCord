// HexCord adaptation of Argon · src/equicordplugins/globalBadges/index.tsx
/*
 * Vencord, a Discord client mod
 * Copyright (c) 2025 Vendicated and contributors
 * SPDX-License-Identifier: GPL-3.0-or-later
 */
import definePlugin, { OptionType } from "@utils/types";
import { definePluginSettings } from "@api/Settings";
import { addProfileBadge, removeProfileBadge, ProfileBadge } from "@api/Badges";
import { Button } from "@components/Button";
import { showToast } from "@webpack/common";
const origin="https://badges.equicord.org";
async function allow(){
    if(!current) return showToast({text:"Enable GlobalBadges first"});
    try {
        if(await VencordNative.csp.isDomainAllowed(origin,["connect-src"])) {
            if(current) void reload();
            return;
        }
        const result=await VencordNative.csp.requestAddOverride(origin,["connect-src"],"GlobalBadges");
        showToast({text:result==="ok"?"Restart Discord to load the badge directory.":"Permission not granted."});
    } catch {showToast({text:"Could not check badge directory permissions."});}
}
const settings=definePluginSettings({
    access:{type:OptionType.COMPONENT,component:()=>IS_WEB?null:<Button onClick={allow}>Allow badge directory</Button>},
    hidden:{type:OptionType.STRING,description:"Hide providers by name, comma separated",default:"vencord"},
    argon:{type:OptionType.BOOLEAN,description:"Include Argon's public directory from GitHub",default:false,onChange:()=>{if(current) void reload();}}
});
let current:AbortController|undefined;
let labels=new Map<string,ProfileBadge[]>();
const source:ProfileBadge={id:"hc-community",getBadges:({userId})=>{
    const hidden=settings.store.hidden.toLowerCase().split(",").map(s=>s.trim());
    return (labels.get(userId)??[]).filter(b=>!hidden.includes(b.name!.toLowerCase()));
}};
async function reload(){
    current?.abort();
    const request=current=new AbortController();
    const next=new Map<string,ProfileBadge[]>();
    const timer=setTimeout(()=>request.abort(),15000);
    try {
        for(const argon of settings.store.argon?[false,true]:[false]){
            const url=argon?"https://raw.githubusercontent.com/Zarak199076/a/refs/heads/main/badges.json":"https://badges.equicord.org/users";
            try {
                if(!argon && !IS_WEB && !await VencordNative.csp.isDomainAllowed(origin,["connect-src"])){
                    if(current===request) showToast({text:"Allow the badge directory in GlobalBadges settings."});
                    continue;
                }
                const response=await fetch(url,{credentials:"omit",redirect:"error",signal:request.signal,referrerPolicy:"no-referrer"});
                if(!response.ok) throw Error();
                const data=await response.json();
                if(request.signal.aborted) return;
                for(const [id,entries] of Object.entries(argon?data:data.users)){
                    if(!/^\d{15,22}$/.test(id)||!Array.isArray(entries)) continue;
                    const badges=next.get(id)??[];
                    for(const b of entries.slice(0,12)){
                        const provider=argon?"Argon":b?.mod;
                        const title=argon?b?.description??b?.id:b?.tooltip;
                        if(typeof provider!=="string"||!/^[\w -]{1,28}$/.test(provider)||typeof title!=="string") continue;
                        const description=provider+" · "+title.slice(0,96);
                        if(badges.some(x=>x.description===description)) continue;
                        const key="hc-community-"+badges.length;
                        badges.push({id:key,key,name:provider,description,
                            component:()=> <span title={description} aria-label={description} style={{fontWeight:600,fontSize:11}}>{provider.slice(0,3).toUpperCase()}</span>});
                    }
                    if(badges.length) next.set(id,badges);
                }
            }catch{
                if(request===current) showToast({text:(argon?"Argon":"Equicord")+" badge directory unavailable.",variant:"critical"});
            }
        }
        if(current===request) labels=next;
    }finally{clearTimeout(timer);}
}

export default definePlugin({
    name: "GlobalBadges",
    description: "Show community profile labels from the Equicord badge directory, with optional Argon labels. No per-profile requests.",
    authors: [{ name: "HypedDomi, Wolfie, thororen", id: 0n }, { name: "HexCord", id: 0n }],
    tags: ["Appearance"],
    settings,
    start(){addProfileBadge(source);void reload();},
    toolboxActions:{"Refresh community labels":()=>void reload()},
    stop(){current?.abort();current=undefined;labels.clear();removeProfileBadge(source);}
});
