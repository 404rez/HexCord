// HexCord adaptation of Kittycord · src/equicordplugins/externalPlayer.desktop/index.tsx
/*
 * Vencord, a Discord client mod
 * Copyright (c) 2026 Vendicated and contributors
 * SPDX-License-Identifier: GPL-3.0-or-later
 */
import definePlugin, { OptionType } from "@utils/types";
import { definePluginSettings } from "@api/Settings";
import { Menu, showToast } from "@webpack/common";
import { isPluginEnabled } from "@api/PluginManager";
import type { PluginNative } from "@utils/types";
import { valid } from "./url";
const settings=definePluginSettings({
    player:{type:OptionType.SELECT,description:"Desktop player",options:[
        {label:"VLC",value:"vlc",default:true},{label:"mpv",value:"mpv"}]},
    loop:{type:OptionType.BOOLEAN,default:false,description:"Loop this file"}
});
async function open(url:string){
    const player=settings.store.player;
    if(!isPluginEnabled("ExternalPlayer")||!confirm("Open in "+player+"? Local processes can see the signed attachment link."))return;
    try{
        const api=VencordNative.pluginHelpers?.ExternalPlayer as PluginNative<typeof import("./native")>|undefined;
        if(!api)throw Error();
        await api.play(url,player,settings.store.loop);
    }catch{showToast({text:"Check that the selected player is installed in its standard desktop location."});}
}
function menu(children:any[],props:any){
    const urls=new Set<string>([props.itemSrc,props.src,props.itemHref,props.mediaItem?.url,
        ...(props.message?.attachments??[]).map((a:any)=>a.url)].filter(valid));
    let i=0;
    for(const url of urls){
        const player=settings.store.player;
        if(player==="mpv"&&isPluginEnabled("OpenInMpv")&&/\.(mp4|mov|webm|mkv|avi|m4v|ogv)$/i.test(new URL(url).pathname))continue;
        const id="hc-external-player-"+ ++i;
        children.push(<Menu.MenuItem id={id} key={id} label={"Open in "+player+" · "+new URL(url).pathname.split("/").pop()} action={()=>open(url)}/>);
    }
}

export default definePlugin({
    name: "ExternalPlayer",
    description: "Open Discord audio and video attachments in VLC or mpv. Requires an installed player.",
    authors: [{ name: "creations", id: 0n }, { name: "HexCord", id: 0n }],
    tags: ["Media"],
    settings,contextMenus:{"message":menu,"image-context":menu}
});
