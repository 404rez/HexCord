// HexCord adaptation of OpenCord · src/testcordplugins/FastGifPicker/index.tsx
/*
 * Vencord, a Discord client mod
 * Copyright (c) 2026 Hisako
 * SPDX-License-Identifier: GPL-3.0-or-later
 */
import definePlugin, { OptionType } from "@utils/types";
import { definePluginSettings } from "@api/Settings";
import { React, useState } from "@webpack/common";
import type { ReactNode, ImgHTMLAttributes } from "react";
const settings=definePluginSettings({
    hover:{type:OptionType.BOOLEAN,default:true,description:"Use still Discord media previews until hover"},
    retry:{type:OptionType.BOOLEAN,default:true,description:"Retry the original preview when a still fails"}
});
type Props=ImgHTMLAttributes<HTMLImageElement>;
export function still(src:string){
    try{
        const u=new URL(src);
        if(u.hostname==="media.discordapp.net" || u.hostname==="images-ext-1.discordapp.net" || u.hostname==="images-ext-2.discordapp.net"){
            u.searchParams.set("animated","false");
            u.searchParams.set("format","webp");
            return u.href;
        }
    } catch { return src; }
    return src;
}
function Lazy(props:Props){
    const [active,set]=useState(false);
    const [failed,retry]=useState("");
    const src=props.src!;
    const current=active || failed===src || !settings.store.hover ? src : still(src);
    return <img {...props} decoding="async" loading="lazy" src={current}
        onMouseEnter={e=>{set(true);props.onMouseEnter?.(e);}} onMouseLeave={e=>{set(false);props.onMouseLeave?.(e);}}
        onError={e=>{ if(current!==src && settings.store.retry) retry(src); else props.onError?.(e); }}/>;
}
function optimize(node:ReactNode):ReactNode {
    if(Array.isArray(node)) return node.map(optimize);
    if(!React.isValidElement<Props>(node)) return node;
    if(node.type==="img" && node.props.src) return <Lazy key={node.key} {...node.props}/>;
    return node.props.children ? React.cloneElement(node,{},optimize(node.props.children)) : node;
}
let active=false;

export default definePlugin({
    name: "FastGifPicker",
    description: "Load picker images lazily, pause animated media previews until hover and retry failed images once.",
    authors: [{ name: "irritably", id: 0n }, { name: "HexCord", id: 0n }],
    tags: ["Media"],
    settings,
    patches:[{find:"#{intl::NO_GIF_FAVORITES_HOW_TO_FAVORITE}",replacement:{
        match:/this\.renderGIF\(\)/, replace:"$self.improve($&)"
    }}],
    start(){active=true;},stop(){active=false;},
    improve(node:ReactNode){return active?optimize(node):node;}
});
