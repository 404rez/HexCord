// HexCord adaptation of nightcord · src/nightcordplugins/previewWebsite/index.tsx
/*
 * Nightcord, a Discord client mod
 * Copyright (c) 2026 Vendicated and contributors
 * SPDX-License-Identifier: GPL-3.0-or-later
 */
import definePlugin, { OptionType } from "@utils/types";
import { definePluginSettings } from "@api/Settings";
import { Button } from "@components/Button";
import { links } from "../../prismdock/links12";
import { React, useState } from "@webpack/common";
const settings = definePluginSettings({
    height:{ type:OptionType.NUMBER, default:320, min:150, max:720, description:"Page height in pixels" }
});
let active=false;
const listeners=new Set<()=>void>();
function subscribe(fn:()=>void){ listeners.add(fn);return ()=>{listeners.delete(fn);}; }
function change(value:boolean){active=value;listeners.forEach(fn=>fn());}
function Guard({url}:{url:string}) {
    return React.useSyncExternalStore(subscribe,()=>active) ? <View url={url}/> : null;
}
function View({ url }: { url:string }) {
    const [open, toggle] = useState(false);
    return <div><Button size="small" onClick={()=>toggle(!open)}>{open ? "Close" : "Load preview"} · {new URL(url).hostname}</Button>
        {open && <iframe title={url} src={url} referrerPolicy="no-referrer" sandbox="" style={{ width:"100%", height:settings.store.height, background:"white" }}/>}</div>;
}

export default definePlugin({
    name: "PreviewWebsite",
    description: "Expand HTTPS links below a message in a script-free frame. Sites may refuse embedding.",
    authors: [{ name: "Nightcord", id: 0n }, { name: "HexCord", id: 0n }],
    tags: ["Utility"],
    settings, dependencies:["MessageAccessoriesAPI"],
    start(){change(true);}, stop(){change(false);},
    renderMessageAccessory({ message }) {
        if (!active || !message?.content || message.content.includes("||")) return null;
        return links(message.content).map(url=><Guard key={url} url={url}/>);
    }
});
