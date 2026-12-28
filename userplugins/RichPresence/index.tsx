// HexCord adaptation of Equicord · src/equicordplugins/richPresence/index.tsx
/*
 * Vencord, a Discord client mod
 * Copyright (c) 2026 Vendicated and contributors
 * SPDX-License-Identifier: GPL-3.0-or-later
 */
import definePlugin from "@utils/types";
import { Button } from "@components/Button";
import { isPluginEnabled } from "@api/PluginManager";
import { FluxDispatcher, TextInput, UserStore, showToast, useState } from "@webpack/common";
const endpoint="https://api.stats.fm";
const socketId="hc-shared-media";
let connection:WebSocket|undefined,job:AbortController|undefined;
let timer:ReturnType<typeof setTimeout>;
let generation=0;
function dispatch(activity:object|null){
    FluxDispatcher.dispatch({type:"LOCAL_ACTIVITY_UPDATE",socketId,activity});
}
export function activity(data:any,osu:boolean){
    const value=osu?data?.beatmap:data?.item?.track;
    const title=osu?value?.title:value?.name;
    if(typeof title!=="string"||!title||data?.error)return null;
    const state=osu?[value.artist,value.version,data.state?.name]:[value.artists?.[0]?.name,value.albums?.[0]?.name];
    return {application_id:osu?"367827983903490050":"1325126169179197500",name:osu?"osu!":"stats.fm",
        type:osu?0:2,flags:1,details:title.slice(0,128),
        state:state.filter(x=>typeof x==="string"&&x).join(" · ").slice(0,128)||"Playing"};
}
function stop(){
    const token=++generation;
    job?.abort();job=undefined;
    connection?.close();connection=undefined;
    clearTimeout(timer);
    FluxDispatcher.wait(()=>{if(token===generation)dispatch(null);});
}
export async function connect(osu:boolean,name:string){
    if(!isPluginEnabled("RichPresence"))return;
    if(!osu&&!/^[\w.-]{1,60}$/.test(name))return showToast({text:"Enter a stats.fm username."});
    stop();
    const token=generation;
    const owner=UserStore.getCurrentUser()?.id;
    const valid=()=>owner&&owner===UserStore.getCurrentUser()?.id&&generation===token;
    function fail(){
        if(token!==generation)return;
        stop();
        showToast({text:"Activity connection unavailable. Check your selected service."});
    }
    try{
        if(!valid())return;
        if(osu){
            const ws=connection=new WebSocket("ws://127.0.0.1:24050/websocket/v2");
            let previous="",next=0;
            ws.onclose=fail;
            ws.onmessage=e=>{
                if(!valid()||Date.now()<next)return;
                next=Date.now()+5000;
                try{
                    const result=activity(JSON.parse(e.data),true);
                    const key=JSON.stringify(result);
                    if(previous!==key){previous=key;dispatch(result);}
                }catch{fail();}
            };
            return;
        }
        if(!IS_WEB&&!await VencordNative.csp.isDomainAllowed(endpoint,["connect-src"])){
            if(!valid())return;
            const result=await VencordNative.csp.requestAddOverride(endpoint,["connect-src"],"RichPresence");
            return showToast({text:result==="ok"?"Restart Discord to connect.":"Permission not granted."});
        }
        async function poll(){
            if(!valid())return;
            const controller=job=new AbortController();
            try{
                const response=await fetch(endpoint+"/api/v1/users/"+encodeURIComponent(name)+"/streams/current",{
                    credentials:"omit",redirect:"error",referrerPolicy:"no-referrer",
                    signal:AbortSignal.any([controller.signal,AbortSignal.timeout(10000)])
                });
                if(!response.ok)throw Error();
                const data=await response.json();
                if(valid()){dispatch(activity(data,false));timer=setTimeout(poll,30000);}
            }catch{fail();}
        }
        await poll();
    }catch{fail();}
}
function Panel(){
    const [username,set]=useState("");
    return <><p>Share current metadata publicly until stopped. Choose one source.</p>
        <TextInput value={username} onChange={set} placeholder="stats.fm username" aria-label="stats.fm username"/>
        <Button onClick={()=>connect(false,username.trim())}>Share stats.fm</Button>
        <Button onClick={()=>connect(true,"")}>Share local tosu game</Button>
        <Button onClick={stop}>Stop sharing</Button></>;
}

export default definePlugin({
    name: "RichPresence",
    description: "Share stats.fm playback or local tosu beatmap metadata as Discord activity after explicitly connecting.",
    tags: ["Activity", "Media"],
    authors: [{ name: "vmohammad, AutumnVN, Crxa, SerStars, ZcraftElite, qouesm, RyanCaoDev, Prince527, creations, Star123451, dev0xz02", id: 0n }, { name: "HexCord", id: 0n }],
    settingsAboutComponent:()=>isPluginEnabled("RichPresence")?<Panel/>:<p>Enable RichPresence to choose a service.</p>,
    toolboxActions:{"Stop sharing stats.fm or tosu":stop},
    flux:{LOGOUT:stop},stop
});
