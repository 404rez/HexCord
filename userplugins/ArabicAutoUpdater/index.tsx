// HexCord adaptation of OpenCord · src/esharqplugins/arabicAutoUpdater/index.tsx
/*
 * Vencord, a Discord client mod
 * Copyright (c) 2026 Vendicated and contributors
 * SPDX-License-Identifier: GPL-3.0-or-later
 */
import definePlugin, { OptionType } from "@utils/types";
import { definePluginSettings } from "@api/Settings";
import { Button } from "@components/Button";
import { isPluginEnabled } from "@api/PluginManager";
import { showToast, useState } from "@webpack/common";
const settings=definePluginSettings({
    arabic:{type:OptionType.BOOLEAN,default:false,description:"Use Arabic update notices"},
    startup:{type:OptionType.BOOLEAN,default:true,description:"Check the public GitHub repository when the plugin starts"},
    seen:{type:OptionType.CUSTOM,default:""}
});
const version="1.3";
const endpoint="https://api.github.com/repos/404rez/PrismDock/commits/main";
let job:AbortController|undefined;
export function newer(value:string,base:string){
    const parse=(v:string)=>v.split(".").map(Number);
    const [a,b]=parse(value),[x,y]=parse(base);
    return a>x || a===x && b>y;
}
async function check(manual=false){
    job?.abort();
    const next=job=new AbortController();
    const ar=settings.store.arabic;
    try{
        const res=await fetch(endpoint,{credentials:"omit",redirect:"error",signal:next.signal});
        if(!res.ok) throw Error();
        const json=await res.json();
        if(next.signal.aborted) return;
        const release=/^Release HexCord (\d+\.\d+)\b/i.exec(json.commit?.message ?? "")?.[1];
        if(!release) return ar?"تعذر تحديد الإصدار":"No release version on the latest commit";
        if(!newer(release,version)) return ar?"الإصدار محدث":"Up to date";
        const text=(ar?"يتوفر إصدار جديد ":"New HexCord source release ")+release;
        if(!manual && settings.store.seen!==release) showToast({text});
        settings.store.seen=release;
        return text;
    } catch { return ar?"فشل التحقق":"Update check unavailable"; }
}
function Panel(){
    const [status,set]=useState("");
    return <><Button onClick={async()=>set(await check(true) ?? "")}>Check GitHub</Button>
        <p role="status" dir="auto">{status}</p>
        <a href="https://github.com/404rez/PrismDock" target="_blank" rel="noreferrer">HexCord repository</a></>;
}

export default definePlugin({
    name: "ArabicAutoUpdater",
    description: "Check for newer HexCord source releases on startup and show an English or Arabic update reminder.",
    authors: [{ name: "thororen", id: 0n }, { name: "HexCord", id: 0n }],
    tags: ["Utility"],
    settings,
    start(){if(settings.store.startup) void check();},stop(){job?.abort();job=undefined;},
    settingsAboutComponent: () => isPluginEnabled("ArabicAutoUpdater") ? <Panel/> : <p>Enable ArabicAutoUpdater to use these controls.</p>
});
