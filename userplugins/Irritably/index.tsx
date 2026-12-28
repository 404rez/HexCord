// HexCord adaptation of OpenCord · src/illegalcordplugins/ClientDiagnostics/index.tsx
/*
 * Vencord, a Discord client mod
 * Copyright (c) 2026 Vendicated and contributors
 * SPDX-License-Identifier: GPL-3.0-or-later
 */
import { isPluginEnabled } from "@api/PluginManager";
import definePlugin from "@utils/types";
import { Button } from "@components/Button";
import Plugins from "~plugins";
import { useState } from "@webpack/common";
interface Stat { count:number; peak:number; total:number; }
const rows=new Map<string,Stat>();
const undo:Array<()=>void>=[];
export function watch(obj:object,key:string,name:string){
    const target=obj as Record<string,unknown>;
    const original=target[key];
    if(typeof original!=="function" || !Object.getOwnPropertyDescriptor(obj,key)?.writable) return;
    function timed(this:unknown,...args:unknown[]){
        const start=performance.now();
        try { return Reflect.apply(original as Function,this,args); }
        finally {
            const ms=performance.now()-start;
            const r=rows.get(name) ?? {count:0,peak:0,total:0};
            r.count++;r.total+=ms;r.peak=Math.max(r.peak,ms);rows.set(name,r);
        }
    }
    target[key]=timed;
    undo.push(()=>{if(target[key]===timed) target[key]=original;});
}
function snapshot(){return [...rows].sort((a,b)=>b[1].total-a[1].total);}
function Panel(){
    const [data,set]=useState(snapshot);
    return <><Button onClick={()=>set(snapshot())}>Refresh measurements</Button>
        <Button onClick={()=>{rows.clear();set([]);}}>Reset</Button>
        <p>Commands and toolbox actions invoked after enabling · excludes async waits</p>
        {data.map(([name,r])=><p key={name}>{name} · {r.count} calls · {r.total.toFixed(2)} ms total · {r.peak.toFixed(2)} ms peak</p>)}</>;
}

export default definePlugin({
    name: "Irritably",
    description: "Measure synchronous command and toolbox callback time per plugin, without recording arguments.",
    authors: [{ name: "irritably", id: 0n }, { name: "HexCord", id: 0n }],
    tags: ["Developers"],
    settingsAboutComponent:()=>isPluginEnabled("Irritably") ? <Panel/> : <p>Enable the plugin to use these controls.</p>,
    start(){
        for(const [name,p] of Object.entries(Plugins)){
            for(const cmd of p.commands ?? []) watch(cmd,"execute",name+" /"+cmd.name);
            if(p.toolboxActions && typeof p.toolboxActions==="object")
                for(const key of Object.keys(p.toolboxActions)) watch(p.toolboxActions,key,name+" · "+key);
        }
    },
    stop(){undo.splice(0).reverse().forEach(fn=>fn());rows.clear();}
});
