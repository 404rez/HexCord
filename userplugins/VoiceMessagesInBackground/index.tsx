// HexCord adaptation of Equicord · src/equicordplugins/voiceMessagesInBackground/index.tsx
/*
 * Vencord, a Discord client mod
 * Copyright (c) 2026 Vendicated and contributors
 * SPDX-License-Identifier: GPL-3.0-or-later
 */
import definePlugin from "@utils/types";
import { Menu, showToast, UserStore } from "@webpack/common";
import { attachmentUrl } from "../../prismdock/files11";
let panel:HTMLElement|undefined;
let audio:HTMLAudioElement|undefined;
let active=false;
function close() {
    if(audio){audio.pause();audio.removeAttribute("src");audio.load();}
    audio=undefined;panel?.remove();panel=undefined;
}
function play(url:string,owner:string) {
    if(!active || !owner || owner!==UserStore.getCurrentUser()?.id || !attachmentUrl(url)) return;
    close();
    panel=document.createElement("section");
    panel.ariaLabel="Voice note";
    panel.style.cssText="position:fixed;right:16px;bottom:84px;z-index:1001;padding:8px;display:flex;align-items:center;gap:8px;background:var(--background-surface-high,#222);border-radius:16px;max-width:90vw";
    const player=audio=document.createElement("audio");
    player.controls=true;player.src=url;
    player.style.maxWidth="70vw";
    const button=document.createElement("button");
    button.textContent="Close";
    button.style.cssText="color:var(--text-normal);cursor:pointer";
    button.onclick=close;
    panel.append(player,button);document.body.append(panel);
    player.play().catch(()=>{if(player===audio) showToast({text:"Voice note unavailable. Try playing manually."});});
}

export default definePlugin({
    name: "VoiceMessagesInBackground",
    description: "Play a voice note across channels from its message menu with a floating seekable player.",
    authors: [{ name: "ELJoOker", id: 0n }, { name: "HexCord", id: 0n }],
    tags: ["Media"],
    contextMenus:{ message(children,{message}) {
        const owner=UserStore.getCurrentUser()?.id;
        const file=message?.attachments?.find(f=>!f.spoiler && !f.filename.startsWith("SPOILER_") &&
            f.content_type?.startsWith("audio/") && attachmentUrl(f.url));
        if(owner && file) children.push(<Menu.MenuItem id="hc-background-note" label="Play across channels" action={()=>play(file.url,owner)}/>);
    }},
    start(){active=true;},stop(){active=false;close();},flux:{LOGOUT:close}
});
