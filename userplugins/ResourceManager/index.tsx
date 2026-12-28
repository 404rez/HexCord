// HexCord adaptation of OpenCord · src/mallcordplugins/resourceManager/index.ts
/*
 * Vencord, a Discord client mod
 * Copyright (c) 2026 Vendicated and contributors
 * SPDX-License-Identifier: GPL-3.0-or-later
 */
import definePlugin, { OptionType } from "@utils/types";
import { definePluginSettings } from "@api/Settings";
import { Button } from "@components/Button";
import { isPluginEnabled } from "@api/PluginManager";
import Plugins from "~plugins";
import { useState } from "@webpack/common";
const settings=definePluginSettings({
    minutes:{type:OptionType.NUMBER,min:1,max:1440,default:30,description:"Retain entries for this many minutes after creation"},
    automatic:{type:OptionType.BOOLEAN,default:true,description:"Prune expired entries every five minutes"},
    translations:{type:OptionType.BOOLEAN,default:false,description:"Include MessageTranslate results. Pruned translations disappear from chat."}
});
type Source={pruneCache:(cutoff:number)=>number;cacheSize:()=>number};
let active=false,removed=0,timer:ReturnType<typeof setInterval>|undefined;
function caches(){
    return (settings.store.translations?["AppleEmojis","MessageTranslate"]:["AppleEmojis"]).map(name=>
        [name,Plugins[name] as unknown as Source] as const).filter(([,p])=>typeof p?.pruneCache==="function");
}
function prune(all=false){
    if(!active)return;
    const cutoff=all?Infinity:Date.now()-Math.max(1,settings.store.minutes)*60000;
    for(const [,p] of caches())removed+=p.pruneCache(cutoff);
}
function Panel(){
    const [,update]=useState(0);
    const refresh=()=>update(x=>x+1);
    return <>{caches().map(([n,p])=><p key={n}>{n} · {p.cacheSize()} cached entries</p>)}
        <p>{removed} removed this session</p>
        <Button onClick={refresh}>Refresh</Button><Button onClick={()=>{prune();refresh();}}>Prune expired</Button>
        <Button onClick={()=>{if(confirm("Clear selected derived caches?")){prune(true);refresh();}}}>Clear selected caches</Button></>;
}

export default definePlugin({
    name: "ResourceManager",
    description: "Measure and prune generated emoji and translation caches. Choose retention time and review what can be released.",
    authors: [{ name: "Sharp", id: 0n }, { name: "HexCord", id: 0n }],
    tags: ["Utility"],
    settings,
    start(){active=true;timer=setInterval(()=>{if(settings.store.automatic)prune();},300000);},
    stop(){active=false;clearInterval(timer);removed=0;},
    settingsAboutComponent: () => isPluginEnabled("ResourceManager") ? <Panel/> : <p>Enable ResourceManager to use these controls.</p>
});
