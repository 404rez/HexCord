// HexCord adaptation of Kittycord · src/kittycordplugins/shareSetup/index.tsx
/*
 * Kittycord, a Discord client mod
 * Copyright (c) 2025 Vendicated and contributors
 * SPDX-License-Identifier: GPL-3.0-or-later
 */
import { isPluginEnabled } from "@api/PluginManager";
import definePlugin from "@utils/types";
import { Button } from "@components/Button";
import Plugins from "~plugins";
import { Settings } from "@api/Settings";
import { saveFile } from "@utils/web";
import { preview,type PreviewProps } from "../../prismdock/files11";
import { useState } from "@webpack/common";
function eligible(name:string) {
    return Object.hasOwn(Plugins,name) && !Plugins[name].required && !Plugins[name].hidden;
}
export function parse(text:string):string[]{
    const input=JSON.parse(text);
    if(input.format!=="hexcord-list-1" || !Array.isArray(input.plugins)) throw Error();
    return [...new Set<string>(input.plugins.filter((p:unknown)=>typeof p==="string" && eligible(p)))].sort();
}
function View({data}:PreviewProps){
    const [,update]=useState(0);
    let list:string[];
    try{list=parse(new TextDecoder().decode(data));}catch{return <p>Invalid plugin list</p>;}
    return <><p>{list.length} recognized plugins. Mark favorites to review in the library.</p>
        {list.map(k=><label key={k} style={{display:"block"}}>
            <input type="checkbox" checked={!!Settings.plugins[k]?.isFavorite} onChange={e=>{
                Settings.plugins[k].isFavorite=e.target.checked;update(v=>v+1);
            }}/> {k}</label>)}</>;
}
function Panel(){
    const list=Object.keys(Plugins).filter(k=>eligible(k) && Settings.plugins[k]?.enabled).sort();
    const [include,set]=useState(list);
    return <><p>Only names are included. Attach the saved file to share it.</p>
        <Button onClick={()=>saveFile(new File([JSON.stringify({format:"hexcord-list-1",plugins:include})],"setup.hexcord.json",{type:"application/json"}))}>
            Save list of {include.length} plugins</Button>
        {list.map(k=><label key={k} style={{display:"block"}}><input type="checkbox" checked={include.includes(k)}
            onChange={e=>set(e.target.checked?[...include,k]:include.filter(n=>n!==k))}/> {k}</label>)}</>;
}

export default definePlugin({
    name: "ShareSetup",
    description: "Share an enabled-plugin list as JSON. Preview a received list and favorite individual entries.",
    authors: [{ name: "Kittycord", id: 0n }, { name: "HexCord", id: 0n }],
    tags: ["Utility"],
    settingsAboutComponent:()=>isPluginEnabled("ShareSetup")?<Panel/>:<p>Enable the plugin to use these controls.</p>,dependencies:["MessageAccessoriesAPI"],
    ...preview("Review shared setup",/\.hexcord\.json$/i,64000,View)
});
