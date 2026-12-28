// SPDX-License-Identifier: GPL-3.0-or-later
import { isPluginEnabled } from "@api/PluginManager";
import { Button } from "@components/Button";
import type { PluginNative } from "@utils/types";
import { FluxDispatcher, UserStore, showToast, useState } from "@webpack/common";
import type { Action, App, Track } from "./native";

type Native=PluginNative<typeof import("./native")>;
const native=()=>VencordNative.pluginHelpers?.MusicControls as Native|undefined;
export function release(app:App){
    void native()?.release(app).catch(()=>showToast({text:"Media helper will close after timeout."}));
}
export async function command(app:App,action:Action){
    if(!isPluginEnabled(app))return "Enable the plugin first.";
    try{
        const result=await native()?.read(app,action);
        if(!result || result.status==="Error")throw Error();
        return [result.status,result.name,result.artist].filter(Boolean).join(" · ");
    }catch{
        const text="Windows media session unavailable.";
        showToast({text});
        return text;
    }
}
export function Controls({app}:{app:App}){
    const [label,set]=useState("Select Refresh to read the current Windows session.");
    const run=async(action:Action)=>set(await command(app,action));
    return <><p role="status">{label}</p><div style={{display:"flex",flexWrap:"wrap",gap:6}}>
        <Button onClick={()=>run("read")}>Refresh</Button>
        <Button onClick={()=>run("previous")}>Previous</Button>
        <Button onClick={()=>run("toggle")}>Play or pause</Button>
        <Button onClick={()=>run("next")}>Next</Button>
    </div></>;
}

type Display=(playing:boolean)=>number;
let display:Display|undefined;
export function setDisplay(fn?:Display){display=fn;}
export function player(app:App,id:string,name:string,details:()=>{artist:boolean;album:boolean;interval:number;listen:boolean}){
    let timer:ReturnType<typeof setTimeout>;
    let generation=0,previous="";
    function publish(track?:Track){
        const {artist,album,listen}=details();
        const playing=!!track?.name && track.status==="Playing";
        const status=app==="AppleMusicRichPresence"?display?.(playing)??0:0;
        const activity=playing?{application_id:id,name,type:listen?2:0,flags:1,
            details:track!.name!.slice(0,128),
            state:[artist&&track!.artist,album&&track!.album].filter(Boolean).join(" · ").slice(0,128)||name,
            status_display_type:status}:null;
        const key=JSON.stringify(activity);
        if(key===previous||(!activity&&!previous))return;
        previous=key;
        FluxDispatcher.dispatch({type:"LOCAL_ACTIVITY_UPDATE",socketId:"hc-"+app,activity});
    }
    function stop(){
        const token=++generation;
        clearTimeout(timer);
        release(app);
        FluxDispatcher.wait(()=>{if(token===generation)publish();});
    }
    function start(){
        clearTimeout(timer);
        const token=++generation;
        const owner=UserStore.getCurrentUser()?.id;
        async function tick(){
            if(token!==generation)return;
            if(!owner||owner!==UserStore.getCurrentUser()?.id)return stop();
            try{
                const result=await native()?.read(app,"read");
                if(token!==generation)return;
                if(!result||result.status==="Error")throw Error();
                if(owner!==UserStore.getCurrentUser()?.id)return stop();
                publish(result);
                timer=setTimeout(tick,details().interval*1000);
            }catch{
                if(token===generation){
                    stop();
                    showToast({text:name+" requires a working Windows desktop media session. Retry from the toolbox."});
                }
            }
        }
        // PluginCard persists enabled state after start returns.
        void Promise.resolve().then(tick);
    }
    return {start,stop};
}
