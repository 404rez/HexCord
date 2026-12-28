// HexCord adaptation of TestCord · src/testcordplugins/SevenTVEmotes/index.tsx
/*
 * Vencord, a Discord client mod
 * Copyright (c) 2026 Vendicated and contributors
 * SPDX-License-Identifier: GPL-3.0-or-later
 */
import { isPluginEnabled } from "@api/PluginManager";
import definePlugin from "@utils/types";
import { Button } from "@components/Button";
import { copyWithToast } from "@utils/discord";
import { Modal, closeModal, openModal, TextInput, useEffect, useState } from "@webpack/common";
const requests=new Set<AbortController>();
const key="hc-7tv";
interface Emote { name:string; id:string; }
function Panel() {
    const [query,filter]=useState("");
    const [items,set]=useState<Emote[]>([]);
    const [status,notify]=useState("Select Load to contact 7TV.");
    const [job] = useState(()=>new AbortController());
    useEffect(()=>{requests.add(job);return ()=>{requests.delete(job);job.abort();};},[job]);
    async function load() {
        if(!isPluginEnabled("SevenTVEmotes")) return;
        notify("Loading…");
        try {
            const res=await fetch("https://7tv.io/v3/emote-sets/global",{signal:job.signal,credentials:"omit",redirect:"error"});
            const list:Emote[]=(await res.json()).emotes;
            set(list.filter(e=>typeof e.name==="string" && /^[A-Za-z0-9]{20,30}$/.test(e.id)).slice(0,500));
            notify("Click to copy a link");
        } catch { notify("Could not load 7TV"); }
    }
    return <><Button onClick={load}>Load global emotes</Button><p>{status}</p>
        <TextInput aria-label="Search emotes" value={query} onChange={filter}/>
        {items.filter(e=>e.name.toLowerCase().includes(query.toLowerCase())).map(e=>{
            const url="https://cdn.7tv.app/emote/"+e.id+"/2x.webp";
            return <button key={e.id} title={e.name} onClick={()=>copyWithToast(url)}><img loading="lazy" src={url} alt={e.name} height={48}/></button>;
        })}</>;
}

export default definePlugin({
    name: "SevenTVEmotes",
    description: "Browse and filter the 7TV global emote set and copy an emote link for your draft.",
    authors: [{ name: "lolsper", id: 0n }, { name: "HexCord", id: 0n }],
    tags: ["Media"],
    settingsAboutComponent:()=>isPluginEnabled("SevenTVEmotes") ? <Panel/> : <p>Enable the plugin to use these controls.</p>,
    toolboxActions: { "7TV emotes":()=>openModal(props=><Modal {...props} title="7TV"><Panel/></Modal>,{modalKey:key}) },
    stop(){requests.forEach(job=>job.abort());requests.clear();closeModal(key);}
});
