// HexCord adaptation of nightcord · src/nightcordplugins/fastDiscord/index.tsx
/*
 * Nightcord, a Discord client mod
 * Copyright (c) 2026 Vendicated and contributors
 * SPDX-License-Identifier: GPL-3.0-or-later
 */
import definePlugin, { OptionType } from "@utils/types";
import { definePluginSettings } from "@api/Settings";
const settings=definePluginSettings({
    pause:{type:OptionType.BOOLEAN,default:true,description:"Pause muted looping chat videos when Discord is hidden"},
    activity:{type:OptionType.BOOLEAN,default:false,description:"Hide activity rows in the member list",onChange:()=>refresh()},
    offscreen:{type:OptionType.BOOLEAN,default:true,description:"Skip painting offscreen attachment previews",onChange:()=>refresh()}
});
let style:HTMLStyleElement|undefined;
const paused=new Set<HTMLVideoElement>();
function restore(){
    for(const video of paused) if(video.isConnected && video.muted && video.loop) void video.play().catch(()=>{});
    paused.clear();
}
function update(){
    if(!document.hidden || !settings.store.pause) return restore();
    for(const video of document.querySelectorAll<HTMLVideoElement>('[id^="chat-messages-"] video')){
        if(video.muted && video.loop && !video.paused && !video.srcObject){
            paused.add(video);video.pause();
        }
    }
}
function refresh(){
    if(style) style.textContent=(settings.store.activity?'[class*="member_"] [class*="activity_"]{display:none!important}':"")+
        (settings.store.offscreen?'[id^="chat-messages-"] [class*="imageWrapper_"]{content-visibility:auto;contain-intrinsic-size:auto 160px}':"");
}

export default definePlugin({
    name: "FastDiscord",
    description: "Reduce background work by suspending muted looping chat previews and deferring offscreen media rendering.",
    authors: [{ name: "Snayz", id: 0n }, { name: "HexCord", id: 0n }],
    tags: ["Utility"],
    settings,
    start(){ style=document.createElement("style");document.head.append(style);refresh();document.addEventListener("visibilitychange",update);update(); },
    stop(){ document.removeEventListener("visibilitychange",update);style?.remove();style=undefined;restore(); }
});
