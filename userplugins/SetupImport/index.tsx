// HexCord adaptation of Kittycord · src/kittycordplugins/setupImport/index.tsx
/*
 * Kittycord, a Discord client mod
 * Copyright (c) 2026 Vendicated and contributors
 * SPDX-License-Identifier: GPL-3.0-or-later
 */
import { isPluginEnabled } from "@api/PluginManager";
import definePlugin, { OptionType } from "@utils/types";
import { Button } from "@components/Button";
import Plugins from "~plugins";
import { Settings } from "@api/Settings";
import { useState } from "@webpack/common";
import { downloadSettingsBackup } from "@api/SettingsSync/offline";
interface Change { plugin:string;key:string;value:boolean; }
export function changes(json:string){
    const data=JSON.parse(json);
    const incoming=data.settings?.plugins ?? data.plugins;
    if(!incoming || typeof incoming!=="object") throw Error();
    const rows:Change[]=[];
    for(const [plugin,p] of Object.entries(Plugins)){
        if(!Object.hasOwn(incoming,plugin) || p.required || p.hidden) continue;
        const saved=incoming[plugin];
        if(!saved || typeof saved!=="object") continue;
        const keys=["isFavorite",...Object.entries(p.settings?.def ?? {}).filter(([key,d])=>d.type===OptionType.BOOLEAN &&
            !d.hidden && !d.onChange && !d.disabled && !d.restartNeeded && key!=="enabled").map(([k])=>k)];
        for(const key of keys){
            if(Object.hasOwn(saved,key) && typeof saved[key]==="boolean" && Boolean(Settings.plugins[plugin]?.[key])!==saved[key])
                rows.push({plugin,key,value:saved[key]});
        }
    }
    return rows;
}
function Panel(){
    const [rows,set]=useState<Change[]>([]);
    const [message,notify]=useState("");
    async function read(file?:File){
        set([]);
        try{
            if(!file || file.size>8*1024*1024) throw Error();
            const found=changes(await file.text());
            set(found);notify(found.length+" compatible changes. Enabled states and CSS are excluded.");
        }catch{notify("Choose a settings backup under 8 MiB.");}
    }
    return <><Button onClick={()=>downloadSettingsBackup()}>Back up current settings first</Button>
        <input aria-label="Select Vencord backup" type="file" accept=".json" onChange={e=>read(e.target.files?.[0])}/>
        <p role="status">{message}</p>
        {rows.map(r=><Button key={r.plugin+"."+r.key} onClick={()=>{
            Settings.plugins[r.plugin][r.key]=r.value;
            set(rows.filter(item=>item!==r));notify("Applied "+r.plugin+" · "+r.key);
        }}>Apply {r.plugin} · {r.key} → {r.value?"on":"off"}</Button>)}</>;
}

export default definePlugin({
    name: "SetupImport",
    description: "Review a local Vencord settings backup and selectively import compatible switches and favorites.",
    authors: [{ name: "Kittycord", id: 0n }, { name: "HexCord", id: 0n }],
    tags: ["Utility"],
    settingsAboutComponent:()=>isPluginEnabled("SetupImport")?<Panel/>:<p>Enable the plugin to use these controls.</p>,
});
