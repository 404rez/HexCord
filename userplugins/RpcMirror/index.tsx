// HexCord adaptation of TestCord · src/testcordplugins/rpcMirror/index.tsx
/*
 * Vencord, a Discord client mod
 * Copyright (c) 2026 Vendicated and contributors
 * SPDX-License-Identifier: GPL-3.0-or-later
 */
import definePlugin, { OptionType } from "@utils/types";
import { definePluginSettings } from "@api/Settings";
import { Button } from "@components/Button";
import { FluxDispatcher, PresenceStore, UserStore, TextInput, showToast, useState } from "@webpack/common";
import type { PluginNative } from "@utils/types";
import { isPluginEnabled } from "@api/PluginManager";
import { sanitize } from "./activity";
const settings=definePluginSettings({
    music:{type:OptionType.BOOLEAN,default:true,description:"Mirror listening activity only"},
    ignore:{type:OptionType.STRING,default:"",description:"Ignore application names or IDs, comma separated"}
});
const api=()=>VencordNative.pluginHelpers?.RpcMirror as PluginNative<typeof import("./native")>|undefined;
let timer:ReturnType<typeof setTimeout>;
let mode:"share"|"receive"|undefined,code="",generation=0,previous="";
function send(activity:ReturnType<typeof sanitize>){
    const value=JSON.stringify(activity);
    if(value===previous)return;
    previous=value;
    FluxDispatcher.dispatch({type:"LOCAL_ACTIVITY_UPDATE",socketId:"hc-rpc-mirror",activity});
}
function stop(){
    ++generation;clearTimeout(timer);
    if(mode==="share")void api()?.clear(code).catch(()=>showToast({text:"Temporary mirror entry expires in 18 seconds."}));
    if(mode==="receive")FluxDispatcher.wait(()=>{if(mode!=="receive")send(null);});
    mode=undefined;code="";
}
function begin(action:"share"|"receive",input:string){
    const client=api();
    const owner=UserStore.getCurrentUser()?.id;
    if(!isPluginEnabled("RpcMirror")||!client||!owner)return showToast({text:"Requires desktop Discord."});
    if(action==="receive"&&!/^[a-f0-9]{16}$/.test(input))return showToast({text:"Enter the source window's 16-character code."});
    stop();
    mode=action;
    code=action==="share"?crypto.randomUUID().replaceAll("-","").slice(0,16):input;
    const token=generation;
    async function tick(){
        if(token!==generation)return;
        if(UserStore.getCurrentUser()?.id!==owner)return stop();
        try{
            function permitted(v:unknown){
                const a=sanitize(v);
                if(!a||settings.store.music&&a.type!==2)return null;
                const skip=settings.store.ignore.toLowerCase().split(",").map(s=>s.trim());
                return skip.includes(a.application_id)||skip.includes(a.name.toLowerCase())?null:a;
            }
            if(action==="share"){
                const a=PresenceStore.getActivities(owner!).map(permitted).find(Boolean);
                if(a)await client!.write(code,a);else await client!.clear(code);
            }else{
                const a=await client!.read(code);
                if(token===generation&&owner===UserStore.getCurrentUser()?.id)send(permitted(a));
            }
            if(token===generation)timer=setTimeout(tick,5000);
        }catch{if(token===generation){stop();showToast({text:"Could not access local mirror session."});}}
    }
    void tick();
}
function Panel(){
    const [input,type]=useState("");
    const [label,set]=useState(mode?mode+" · "+code:"Off");
    function run(action?:"share"|"receive"){
        if(action)begin(action,input.trim());else stop();
        set(mode?mode+" · "+code:"Off");
    }
    return <><p>Share writes title, artist or game details to a temporary file in your HexCord data folder. Receiving displays them publicly. Both clients must run HexCord.</p>
        <p style={{userSelect:"text"}} role="status">{label}</p>
        <Button onClick={()=>run("share")}>Start sharing</Button>
        <TextInput value={input} onChange={type} placeholder="Session code" aria-label="Session code"/>
        <Button onClick={()=>run("receive")}>Receive and publish</Button>
        <Button onClick={()=>run()}>Disconnect</Button></>;
}

export default definePlugin({
    name: "RpcMirror",
    description: "Share one playing or listening activity across two HexCord desktop clients on this computer using a temporary session code.",
    authors: [{ name: "x2b", id: 0n }, { name: "HexCord", id: 0n }],
    tags: ["Activity"],
    start(){void api()?.prune().catch(()=>console.warn("Could not check expired mirror entries"));},
    settings,settingsAboutComponent:Panel,stop,flux:{LOGOUT:stop}
});
