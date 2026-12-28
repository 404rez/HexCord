// HexCord adaptation of Equicord · src/equicordplugins/songSpotlight.desktop/index.tsx
/*
 * Vencord, a Discord client mod
 * Copyright (c) 2026 Vendicated and contributors
 * SPDX-License-Identifier: GPL-3.0-or-later
 */
import definePlugin from "@utils/types";
import { Button } from "@components/Button";
import { TextInput, UserProfileStore, Menu, useState } from "@webpack/common";
import { copyWithToast } from "@utils/discord";
export function links(bio:string){
    const found=new Set<string>();
    for(const raw of bio.match(/https:\/\/[^\s<>]+/g)??[]){
        try{
            const u=new URL(raw);
            if(u.username||u.password||u.port)continue;
            if(u.host==="open.spotify.com"&&/^\/track\/[a-zA-Z0-9]{22}$/.test(u.pathname)||
               u.host==="music.apple.com"&&/^\/\w{2}\/song\/[\w%-]+\/\d+$/.test(u.pathname)||
               u.host==="soundcloud.com"&&/^\/[\w-]+\/[\w-]+$/.test(u.pathname))
                found.add(u.origin+u.pathname);
        }catch{continue;}
    }
    return [...found].slice(0,3);
}
function Panel(){
    const [label,set]=useState("");
    const [url,type]=useState("");
    const list=links(url);
    const bio=("♫ "+label.trim()+"\n"+list.join("\n")).trim();
    return <><p>Enter up to three Spotify track, Apple Music song or SoundCloud links. Paste the result in About Me to feature them publicly.</p>
        <TextInput value={label} onChange={set} placeholder="Spotlight caption" aria-label="Spotlight caption"/>
        <textarea value={url} rows={3} onChange={e=>type(e.currentTarget.value)} aria-label="Track links" style={{width:"100%"}}/>
        <pre style={{whiteSpace:"pre-wrap",overflowWrap:"anywhere"}}>{bio}</pre>
        <Button disabled={!list.length||bio.length>190} onClick={()=>copyWithToast(bio)}>Copy for profile · {bio.length}/190</Button></>;
}
function menu(items:any[],{user}:any){
    if(!user?.id)return;
    const tracks=links(UserProfileStore.getUserProfile(user.id)?.bio??"");
    if(tracks.length)items.push(<Menu.MenuItem id="hc-song-menu" label="Song Spotlight">
        {tracks.map((url,i)=><Menu.MenuItem key={url} id={"hc-song-"+i} label={(i+1)+" · "+new URL(url).host+" · "+new URL(url).pathname.split("/").pop()}
            action={()=>VencordNative.native.openExternal(url)}/>)}
    </Menu.MenuItem>);
}

export default definePlugin({
    name: "SongSpotlight",
    description: "Spotlight track links in Discord profile bios. Prepare a shareable bio and inspect featured tracks from profile menus.",
    authors: [{ name: "nexpid", id: 0n }, { name: "HexCord", id: 0n }],
    tags: ["Appearance", "Media"],
    settingsAboutComponent:Panel,contextMenus:{"user-context":menu,"user-profile-actions":menu}
});
