// HexCord adaptation of Illegalcord · src/illegalcordplugins/configEditor.desktop/index.tsx
/*
 * Vencord, a Discord client mod
 * Copyright (c) 2026 Vendicated and contributors
 * SPDX-License-Identifier: GPL-3.0-or-later
 */
import { isPluginEnabled } from "@api/PluginManager";
import definePlugin, { OptionType } from "@utils/types";
import { definePluginSettings } from "@api/Settings";
import { Button } from "@components/Button";
import { Settings } from "@api/Settings";
import { plugins } from "@api/PluginManager";
import { TextInput, useState } from "@webpack/common";
type Snapshot={ name:string; values:Record<string,boolean> };
const settings=definePluginSettings({ backups:{type:OptionType.CUSTOM,default:[] as Snapshot[]} });
function rows() {
    const result:Record<string,boolean>={};
    for(const [name,plugin] of Object.entries(plugins)) {
        for(const [key,def] of Object.entries(plugin.settings?.def ?? {})) {
            if(def.type!==OptionType.BOOLEAN || def.hidden || def.disabled || def.onChange || def.restartNeeded ||
                !/^[a-z0-9_]+$/i.test(key) || key==="enabled") continue;
            const v=Settings.plugins[name]?.[key];
            if(typeof v==="boolean") result[name+"."+key]=v;
        }
    }
    return result;
}
function Panel() {
    const [query,filter]=useState("");
    const [name,type]=useState("");
    const [values,set]=useState(rows);
    const { backups }=settings.use(["backups"]);
    const [pick,preview]=useState<Snapshot>();
    return <><p>Simple switches only. Settings with custom callbacks are omitted. Review changes individually.</p>
        <TextInput value={name} onChange={type} aria-label="Snapshot name" placeholder="Snapshot name"/>
        <Button disabled={!name.trim()} onClick={()=>{ settings.store.backups=[{name,values:rows()},...backups].slice(0,8); type(""); }}>Save snapshot</Button>
        {backups.map((b,i)=><div key={i}><Button onClick={()=>preview(b)}>Compare {b.name}</Button>
            <Button onClick={()=>{ preview(undefined);settings.store.backups=backups.filter((_,n)=>n!==i); }}>Delete</Button></div>)}
        {pick && <Button onClick={()=>preview(undefined)}>End comparison</Button>}
        <TextInput value={query} onChange={filter} aria-label="Filter switches" placeholder="Plugin or setting"/>
        <div style={{maxHeight:320,overflow:"auto"}}>{Object.entries(values).filter(([k,v])=>k.toLowerCase().includes(query.toLowerCase()) &&
            (!pick || pick.values[k]===!v)).map(([k,v])=><label key={k} style={{display:"block",padding:5}}>
            <input type="checkbox" checked={v} onChange={()=>{
                const [plugin,field]=k.split(".");
                if(rows()[k]===v) Settings.plugins[plugin][field]=!v;
                set(rows());
            }}/> {k}{pick && (v?" · saved off":" · saved on")}</label>)}</div></>;
}

export default definePlugin({
    name: "ConfigEditor",
    description: "Search boolean plugin preferences, edit switches and save named local snapshots.",
    authors: [{ name: "irritably", id: 0n }, { name: "HexCord", id: 0n }],
    tags: ["Developers"],
    settings,settingsAboutComponent:()=>isPluginEnabled("ConfigEditor") ? <Panel/> : <p>Enable the plugin to use these controls.</p>,
});
