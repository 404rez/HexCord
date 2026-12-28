// HexCord adaptation of Kittycord · src/kittycordplugins/kittyDeko/index.tsx
/*
 * Copyright (c) 2025 Vendicated and contributors
 * SPDX-License-Identifier: GPL-3.0-or-later
 */
import definePlugin, { OptionType } from "@utils/types";
import { definePluginSettings } from "@api/Settings";
import { UserStore } from "@webpack/common";
let sheet: HTMLStyleElement | undefined;
const settings=definePluginSettings({
    motif:{type:OptionType.SELECT,description:"Frame motif",options:[
        {label:"Constellation",value:"stars",default:true},{label:"Blossom",value:"flower"},{label:"Moon",value:"moon"}
    ],onChange:refresh},
    tint:{type:OptionType.STRING,description:"Frame color (#RRGGBB)",default:"#b6a2ff",onChange:refresh,
        isValid:(v:string)=>/^#[a-f0-9]{6}$/i.test(v)||"Enter #RRGGBB"},
    chat:{type:OptionType.BOOLEAN,description:"Matching rings on chat avatars",default:true,onChange:refresh}
});
export function frame(motif:string,tint:string){
    const color=/^#[a-f0-9]{6}$/i.test(tint)?tint:"#b6a2ff";
    const glyph=motif==="flower"?'<path d="M0 -3C-8 -14 8 -14 0 -3C12 -10 14 4 3 2C11 12 -3 14 0 4C-8 12 -14 0 -3 1C-11 -7 -1 -12 0 -3Z"/>':
        motif==="moon"?'<path d="M4 -10A10 10 0 1 0 10 5A10 10 0 0 1 4 -10Z"/>':
        '<path d="M0 -12Q1 -1 11 0Q1 1 0 12Q-1 1 -11 0Q-1 -1 0 -12Z"/>';
    const svg='<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 120 120" fill="'+color+'">'+
        '<circle cx="60" cy="60" r="51" fill="none" stroke="'+color+'" stroke-width="3"/>'+
        '<circle cx="60" cy="60" r="55" fill="none" stroke="'+color+'" stroke-dasharray="2 7"/>'+
        '<g transform="translate(95 22)">'+glyph+'</g><g transform="translate(18 89) scale(.8)">'+glyph+'</g></svg>';
    return "data:image/svg+xml,"+encodeURIComponent(svg);
}
export function rules(id:string,motif:string,tint:string,chat:boolean){
    if(!/^\d{15,22}$/.test(id)||!/^#[a-f0-9]{6}$/i.test(tint))return "";
    const path='/avatars/'+id+'/';
    return '[class*="wrapper_"]:has(> svg image[href*="'+path+'"])::after{content:"";position:absolute;inset:-10%;background:center/contain no-repeat url("'+frame(motif,tint)+'");pointer-events:none}'+
        (chat?'[id^="chat-messages-"] img[class*="avatar_"][src*="'+path+'"]{outline:2px solid '+tint+';outline-offset:1px;box-shadow:0 0 0 4px var(--background-base-low,#151515),0 0 0 5px '+tint+'}':"");
}
function refresh(){
    if(sheet)sheet.textContent=rules(UserStore.getCurrentUser()?.id??"",settings.store.motif,settings.store.tint,settings.store.chat);
}
function Panel(){
    const {motif,tint}=settings.use(["motif","tint"]);
    return <><img src={frame(motif,tint)} width={110} height={110} alt="Local frame preview"/><p>Only visible on this client. Requires an uploaded avatar.</p></>;
}

export default definePlugin({
    name: "KittyDeko",
    description: "Decorate your own avatar with original local frames in chat, profiles and the member list. Choose a motif and tint.",
    authors: [{ name: "Kittycord", id: 0n }, { name: "HexCord", id: 0n }],
    tags: ["Appearance"],
    settings,settingsAboutComponent:Panel,
    start(){sheet=document.createElement("style");document.head.append(sheet);UserStore.addChangeListener(refresh);refresh();},
    stop(){UserStore.removeChangeListener(refresh);sheet?.remove();sheet=undefined;},
    flux:{LOGOUT(){if(sheet)sheet.textContent="";}}
});
