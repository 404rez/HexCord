// HexCord adaptation of OpenCord · src/testcordplugins/navidromeRPC/index.tsx
/*
 * Vencord, a Discord client mod
 * Copyright (c) 2025 Vendicated and contributors
 * SPDX-License-Identifier: GPL-3.0-or-later
 */
import definePlugin from "@utils/types";
import { Button } from "@components/Button";
import { isPluginEnabled } from "@api/PluginManager";
import { FluxDispatcher, showToast, UserStore, TextInput, useState } from "@webpack/common";
interface Track {username:string; title?:string; artist?:string; album?:string; minutesAgo?:number}
export function activity(rows:Track[],user:string){
    const track=rows.find(t=>t.username===user && t.title && (t.minutesAgo??0)<3);
    if(!track) return null;
    return {application_id:"1396969056136986775",flags:1,type:2,name:"Navidrome",
        details:track.title!.slice(0,128),state:[track.artist,track.album].filter(Boolean).join(" · ").slice(0,128)||"Playing"};
}
let job:AbortController|undefined;
let timer:ReturnType<typeof setTimeout>;
let active=false;
function publish(value:ReturnType<typeof activity>){
    FluxDispatcher.dispatch({type:"LOCAL_ACTIVITY_UPDATE",socketId:"hc-navidrome",activity:value});
}
function clear(){
    job?.abort();job=undefined;clearTimeout(timer);
    FluxDispatcher.wait(()=>{if(!job) publish(null);});
}
function connect(user:string,api:string){
    if(!active) return;
    clear();
    const owner=UserStore.getCurrentUser()?.id;
    const current=job=new AbortController();
    async function sync(){
        if(current.signal.aborted) return;
        if(!owner || owner!==UserStore.getCurrentUser()?.id) return clear();
        try{
            const res=await fetch("http://127.0.0.1:4533/rest/getNowPlaying.view",{
                method:"POST",body:new URLSearchParams({apiKey:api,v:"1.16.1",c:"HexCord",f:"json"}),
                redirect:"error",credentials:"omit",signal:AbortSignal.any([current.signal,AbortSignal.timeout(10000)])
            });
            if(!res.ok) throw Error();
            const payload=(await res.json())["subsonic-response"];
            if(payload?.status!=="ok") throw Error();
            const value=activity(payload.nowPlaying?.entry??[],user);
            if(!current.signal.aborted && owner===UserStore.getCurrentUser()?.id) publish(value);
        }catch{if(!current.signal.aborted){
            showToast({text:"Check local Navidrome access and OpenSubsonic API key support.",variant:"critical"});
            return clear();
        }}
        if(!current.signal.aborted) timer=setTimeout(sync,30000);
    }
    void sync();
}
function Panel(){
    const [user,set]=useState("");
    const [key,type]=useState("");

    return <><p>Connect only to your own Navidrome on 127.0.0.1 port 4533. Titles from the specified user become public activity.</p>
        <TextInput value={user} onChange={set} aria-label="Navidrome user" placeholder="Exact Navidrome username"/>
        <TextInput type="password" value={key} onChange={type} aria-label="Navidrome API key" placeholder="OpenSubsonic API key"/>
        <Button disabled={!user.trim() || !key.trim()} onClick={()=>{connect(user.trim(),key.trim());type("");}}>Share activity</Button>
        <Button onClick={()=>{clear();}}>Stop sharing</Button></>;
}

export default definePlugin({
    name: "NavidromeRPC",
    description: "Publish recent playback from a local Navidrome server with OpenSubsonic API keys until disconnected.",
    authors: [{ name: "nin0dev", id: 0n }, { name: "HexCord", id: 0n }],
    tags: ["Media"],
    start(){active=true;},stop(){active=false;clear();},flux:{LOGOUT:clear},
    settingsAboutComponent: () => isPluginEnabled("NavidromeRPC") ? <Panel/> : <p>Enable NavidromeRPC to use these controls.</p>
});
