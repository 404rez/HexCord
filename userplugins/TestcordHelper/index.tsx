// HexCord adaptation of TestCord · src/testcordplugins/TestcordHelper/index.tsx
/*
 * Vencord, a Discord client mod
 * Copyright (c) 2026 Vendicated and contributors
 * SPDX-License-Identifier: GPL-3.0-or-later
 */
import definePlugin from "@utils/types";
import { Button } from "@components/Button";
import { isPluginEnabled } from "@api/PluginManager";
import Plugins from "~plugins";
import { FluxDispatcher, useState } from "@webpack/common";
const samples=new Map<string,{count:number,total:number,max:number}>();
let cleanup:(()=>void)|undefined;
function observe(){
    const dispatch=FluxDispatcher.dispatch;
    let enabled=true;
    const wrapper=new Proxy(dispatch,{apply(target,ctx,args){
        if(!enabled)return Reflect.apply(target,ctx,args);
        const event=args[0]?.type;
        if(typeof event!=="string"||!/^[A-Z0-9_]{1,90}$/.test(event))return Reflect.apply(target,ctx,args);
        const start=performance.now();
        try{return Reflect.apply(target,ctx,args);}
        finally{
            if(samples.size<1500||samples.has(event)){
                const sample=samples.get(event)??{count:0,total:0,max:0};
                const delta=performance.now()-start;
                sample.count++;sample.total+=delta;sample.max=Math.max(sample.max,delta);
                samples.set(event,sample);
            }
        }
    }});
    FluxDispatcher.dispatch=wrapper;
    cleanup=()=>{enabled=false;if(FluxDispatcher.dispatch===wrapper)FluxDispatcher.dispatch=dispatch;samples.clear();};
}
function snapshot(){
    const plugins=Object.values(Plugins).filter(p=>p.started&&p.flux);
    return [...samples].sort((a,b)=>b[1].total-a[1].total).slice(0,40).map(([name,s])=>
        name+" × "+s.count+" · "+s.total.toFixed(2)+" ms · peak "+s.max.toFixed(2)+" ms\n"+
        (plugins.filter(p=>Object.hasOwn(p.flux!,name)).map(p=>p.name).join(", ")||"No HexCord listeners")).join("\n\n");
}
function Panel(){
    const [report,set]=useState(snapshot);
    return <><Button onClick={()=>set(snapshot())}>Refresh timings</Button><Button onClick={()=>{samples.clear();set("");}}>Reset</Button>
        <pre style={{whiteSpace:"pre-wrap",overflowWrap:"anywhere",userSelect:"text"}}>{report||"Waiting for events"}</pre></>;
}

export default definePlugin({
    name: "TestcordHelper",
    description: "Profile HexCord event dispatches locally and inspect the busiest plugin subscriptions without capturing message payloads.",
    authors: [{ name: "x2b", id: 0n }, { name: "HexCord", id: 0n }],
    tags: ["Developers"],
    start:observe,stop(){cleanup?.();cleanup=undefined;},flux:{LOGOUT(){samples.clear();}},
    settingsAboutComponent: () => isPluginEnabled("TestcordHelper") ? <Panel/> : <p>Enable TestcordHelper to use these controls.</p>
});
