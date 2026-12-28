// HexCord adaptation of nightcord · src/nightcordplugins/youtubePlayer/index.tsx
/*
 * Nightcord, a Discord client mod
 * Copyright (c) 2026 Vendicated and contributors
 * SPDX-License-Identifier: GPL-3.0-or-later
 */
import definePlugin from "@utils/types";
import { Button } from "@components/Button";
import { isPluginEnabled } from "@api/PluginManager";
import type { PluginNative } from "@utils/types";
import { TextInput, showToast, useState } from "@webpack/common";
const native=()=>VencordNative.pluginHelpers?.YouTubePlayer as PluginNative<typeof import("./native")>|undefined;
export function videoId(value:string){
    const url=new URL(value);
    if(url.protocol!=="https:"||url.username||url.password)throw Error();
    const id=url.hostname==="youtu.be"?url.pathname.slice(1):
        ["youtube.com","www.youtube.com","m.youtube.com"].includes(url.hostname)?
            url.pathname==="/watch"?url.searchParams.get("v"):url.pathname.match(/^\/(?:shorts|embed)\/([\w-]+)$/)?.[1]:null;
    if(!id||!/^[\w-]{11}$/.test(id))throw Error();
    return id;
}
async function openPlayer(input:string){
    if(!isPluginEnabled("YouTubePlayer"))return;
    try{
        const api=native();
        if(!api)throw Error();
        await api.play(videoId(input.trim()));
    }catch{showToast({text:"Enter a valid YouTube video link on Discord desktop."});}
}
function close(){
    void native()?.close().catch(()=>showToast({text:"Close the video window manually."}));
}
function Panel(){
    const [url,set]=useState("");
    return <><TextInput value={url} onChange={set} placeholder="YouTube video link" aria-label="YouTube link"/>
        <Button onClick={()=>openPlayer(url)}>Open in floating player</Button>
        <Button onClick={close}>Close player</Button></>;
}

export default definePlugin({
    name: "YouTubePlayer",
    description: "Open a YouTube video link in a floating, isolated desktop player from settings or the toolbox.",
    tags: ["Activity", "Media"],
    authors: [{ name: "Nightcord", id: 0n }, { name: "HexCord", id: 0n }],
    toolboxActions:{
        "Open YouTube video":()=>{const url=window.prompt("YouTube video link");if(url)void openPlayer(url);},
        "Close YouTube player":close
    },
    settingsAboutComponent:()=>isPluginEnabled("YouTubePlayer")?<Panel/>:<p>Enable on desktop to open the player.</p>,
    flux:{LOGOUT:close},stop:close
});
