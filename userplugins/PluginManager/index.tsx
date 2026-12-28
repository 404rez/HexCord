// HexCord adaptation of TestCord · src/testcordplugins/pluginManager/index.tsx
/*
 * Vencord, a Discord client mod
 * Copyright (c) 2026 Vendicated and contributors
 * SPDX-License-Identifier: GPL-3.0-or-later
 */
import definePlugin from "@utils/types";
import { Button } from "@components/Button";
import { isPluginEnabled } from "@api/PluginManager";
import Plugins from "~plugins";
import { Settings } from "@api/Settings";
import { openPluginModal } from "@components/settings";
import { Modal, closeModal, openModal, TextInput, useState } from "@webpack/common";
const key="hc-management";
function Panel(){
    const [query,filter]=useState("");
    const [active,choose]=useState(false);
    const [dependencies,only]=useState(false);
    const [favorites,starred]=useState(false);
    const [actions,quick]=useState(false);
    const [,update]=useState(0);
    const favorite=(name:string)=>!!Settings.plugins[name]?.isFavorite;
    const names=Object.keys(Plugins).sort((a,b)=>Number(favorite(b))-Number(favorite(a))||a.localeCompare(b));
    const parents=new Map<string,string[]>();
    for(const n of names) if(isPluginEnabled(n)) for(const dep of Plugins[n].dependencies ?? [])
        parents.set(dep,[...parents.get(dep) ?? [],n]);
    return <><TextInput value={query} onChange={filter} placeholder="Find plugin or dependency" aria-label="Find plugin or dependency"/>
        <label><input type="checkbox" checked={active} onChange={()=>choose(!active)}/> Enabled only</label>
        <label><input type="checkbox" checked={dependencies} onChange={()=>only(!dependencies)}/> Used by active plugins</label>
        <label><input type="checkbox" checked={favorites} onChange={()=>starred(!favorites)}/> Favorites</label>
        <label><input type="checkbox" checked={actions} onChange={()=>quick(!actions)}/> Quick actions</label>
        <div style={{maxHeight:420,overflow:"auto"}}>{names.map(n=>{
            const p=Plugins[n], used=parents.get(n) ?? [];
            const deps=p.dependencies ?? [];
            const commands=p.started && n!=="PluginManager" && typeof p.toolboxActions==="object" ? Object.entries(p.toolboxActions??{}) : [];
            if(favorites&&!favorite(n)||actions&&!commands.length)return null;
            if(active && !isPluginEnabled(n) || dependencies && !used.length ||
                ![n,...used,...deps,...commands.map(([label])=>label)].join(" ").toLowerCase().includes(query.toLowerCase())) return null;
            return <details key={n}>
                <summary style={{cursor:"pointer"}}>{n} · {p.started?"Running":isPluginEnabled(n)?"Enabled, inactive":"Off"}</summary>
                <p>Needs {deps.join(", ")||"no dependencies"}</p><p>Used by {used.join(", ")||"no active plugins"}</p>
                {commands.map(([label,action])=><Button key={label} onClick={()=>{
                    if(!p.started||!isPluginEnabled(n))return;
                    closeModal(key);
                    action();
                }}>{label}</Button>)}
                {n!=="PluginManager" && <Button onClick={()=>openPluginModal(p)}>Open settings</Button>}
                {!p.required && !p.hidden && <Button onClick={()=>{Settings.plugins[n].isFavorite=!favorite(n);update(x=>x+1);}}>
                    {favorite(n)?"Remove favorite":"Add favorite"}</Button>}
            </details>;
        })}</div></>;
}
function open(){openModal(props=><Modal {...props} title="Plugin manager"><Panel/></Modal>,{modalKey:key});}
function shortcut(e:KeyboardEvent){
    if(e.ctrlKey && e.shiftKey && e.code==="KeyP" && !e.repeat && !e.defaultPrevented){e.preventDefault();open();}
}

export default definePlugin({
    name: "PluginManager",
    description: "Inspect plugin dependencies, compare active and configured states and manage optional plugins from a shortcut.",
    authors: [{ name: "dot", id: 0n }, { name: "HexCord", id: 0n }],
    tags: ["Developers"],
    start(){document.addEventListener("keydown",shortcut);},
    stop(){document.removeEventListener("keydown",shortcut);closeModal(key);},
    toolboxActions:{"Manage plugins":open},
    settingsAboutComponent: () => isPluginEnabled("PluginManager") ? <Panel/> : <p>Enable PluginManager to use these controls.</p>
});
