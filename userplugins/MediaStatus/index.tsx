// HexCord adaptation of OpenCord · src/testcordplugins/MediaStatus/index.tsx
/*
 * Vencord, a Discord client mod
 * Copyright (c) 2025 Vendicated and contributors
 * SPDX-License-Identifier: GPL-3.0-or-later
 */
import { isPluginEnabled } from "@api/PluginManager";
import definePlugin from "@utils/types";
import { Button } from "@components/Button";
import { FluxDispatcher, UserStore, TextInput, useState } from "@webpack/common";
interface Playback { UserName:string;PlayState?:{IsPaused?:boolean};NowPlayingItem?:{Name:string;SeriesName?:string;Type?:string;Artists?:string[]}; }
export function activity(rows:Playback[],user:string){
    const item=rows.find(r=>r.UserName===user && r.NowPlayingItem && !r.PlayState?.IsPaused)?.NowPlayingItem;
    if(!item?.Name) return null;
    const music=item.Type==="Audio";
    return { application_id:"1333493119525720082",flags:1,type:music?2:3,name:"Jellyfin",
        details:item.Name.slice(0,128),state:(item.SeriesName || item.Artists?.join(", ") || item.Type || "Playing").slice(0,128) };
}
let job:AbortController|undefined;
let timer:ReturnType<typeof setTimeout>;
let active=false;
function publish(value:ReturnType<typeof activity>){
    FluxDispatcher.dispatch({type:"LOCAL_ACTIVITY_UPDATE",socketId:"hc-jellyfin",activity:value});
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
            const res=await fetch("http://127.0.0.1:8096/Sessions",{headers:{"X-Emby-Token":api},redirect:"error",credentials:"omit",signal:current.signal});
            if(!res.ok) throw Error();
            const value=activity(await res.json(),user);
            if(!current.signal.aborted && owner===UserStore.getCurrentUser()?.id) publish(value);
        }catch{if(!current.signal.aborted) publish(null);}
        if(!current.signal.aborted) timer=setTimeout(sync,30000);
    }
    void sync();
}
function Panel(){
    const [user,set]=useState("");
    const [key,type]=useState("");
    const [on,mark]=useState(!!job);
    return <><p>Connect only to your own Jellyfin on 127.0.0.1 port 8096. Titles from the specified user become public activity.</p>
        <TextInput value={user} onChange={set} aria-label="Jellyfin user" placeholder="Exact Jellyfin username"/>
        <TextInput type="password" value={key} onChange={type} aria-label="Jellyfin API key" placeholder="Session API key"/>
        <Button disabled={!user.trim() || !key.trim()} onClick={()=>{connect(user.trim(),key.trim());type("");mark(true);}}>Share activity</Button>
        <Button disabled={!on} onClick={()=>{clear();mark(false);}}>Stop sharing</Button></>;
}

export default definePlugin({
    name: "MediaStatus",
    description: "Publish playback from your local Jellyfin session as a Discord activity until disconnected.",
    authors: [{ name: "x2b and nnenaza", id: 0n }, { name: "HexCord", id: 0n }],
    tags: ["Media"],
    settingsAboutComponent:()=>isPluginEnabled("MediaStatus")?<Panel/>:<p>Enable the plugin to use these controls.</p>,
    start(){active=true;},stop(){active=false;clear();},flux:{LOGOUT:clear}
});
