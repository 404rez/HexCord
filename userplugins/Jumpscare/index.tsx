// HexCord adaptation of nightcord · src/plugins/jumpscare/index.tsx
/*
 * Vencord, a Discord client mod
 * Copyright (c) 2024 Vendicated and contributors
 * SPDX-License-Identifier: GPL-3.0-or-later
 */
import { isPluginEnabled } from "@api/PluginManager";
import definePlugin, { OptionType } from "@utils/types";
import { definePluginSettings } from "@api/Settings";
import { Button } from "@components/Button";
import { showToast } from "@webpack/common";
let image:HTMLImageElement|undefined;
let timer:ReturnType<typeof setTimeout>;
let last=0;
const settings=definePluginSettings({
    chance:{type:OptionType.NUMBER,min:1,max:10000,default:100,description:"One chance per this many channel changes"},
    picture:{type:OptionType.CUSTOM,default:""}
});
function remove(){clearTimeout(timer);image?.remove();image=undefined;}
function show(){
    if(!settings.store.picture || document.hidden || !document.hasFocus() || matchMedia("(prefers-reduced-motion: reduce)").matches ||
        document.documentElement.classList.contains("reduce-motion") || Date.now()-last<10000) return;
    remove();last=Date.now();
    image=document.createElement("img");image.alt="Surprise";image.src=settings.store.picture;
    image.style.cssText="position:fixed;inset:0;margin:auto;max-height:80vh;max-width:80vw;pointer-events:none;z-index:1000";
    document.body.append(image); timer=setTimeout(remove,700);
}
function Panel(){
    return <><p>Choose a still image to activate surprises.</p><input type="file" aria-label="Surprise image" accept="image/jpeg,image/png" onChange={async e=>{
        const file=e.target.files?.[0];
        if(!file || file.size>512000 || !["image/jpeg","image/png"].includes(file.type)) return showToast({text:"Choose PNG or JPEG under 500 KiB."});
        const bmp=await createImageBitmap(file);
        const canvas=document.createElement("canvas");
        const scale=Math.min(1,768/Math.max(bmp.width,bmp.height));
        canvas.width=bmp.width*scale;canvas.height=bmp.height*scale;
        canvas.getContext("2d")?.drawImage(bmp,0,0,canvas.width,canvas.height);bmp.close();
        settings.store.picture=canvas.toDataURL("image/jpeg",0.75);
    }}/><Button onClick={show}>Preview</Button><Button onClick={()=>{remove();settings.store.picture="";}}>Clear</Button></>;
}

export default definePlugin({
    name: "Jumpscare",
    description: "Occasionally show a surprise image after changing channels. Respects reduced motion.",
    authors: [{ name: "surgedevs", id: 0n }, { name: "HexCord", id: 0n }],
    tags: ["Utility"],
    settings,settingsAboutComponent:()=>isPluginEnabled("Jumpscare")?<Panel/>:<p>Enable the plugin to use these controls.</p>,
    flux:{ CHANNEL_SELECT(){ if(Math.random()<1/Math.max(1,settings.store.chance)) show(); } },stop:remove
});
