// HexCord adaptation of nightcord · src/nightcordplugins/SaveVideos/index.tsx
/*
 * Nightcord, a Discord client mod
 * Copyright (c) 2026 contributors
 * SPDX-License-Identifier: GPL-3.0-or-later
 */
import definePlugin from "@utils/types";
import { Button } from "@components/Button";
import { Menu, MessageStore, Modal, openModal, closeModal, SelectedChannelStore, UserStore, useState, useEffect } from "@webpack/common";
import { attachmentUrl, readAttachment } from "../../prismdock/files11";
import { saveFile } from "@utils/web";
import { zipSync } from "fflate";
import type { MessageAttachment } from "@vencord/discord-types";
const key="hc-save-videos";
function Panel({files,channel,owner}:{files:MessageAttachment[];channel:string;owner:string}) {
    const [selected,set]=useState<string[]>([]);
    const [status,notify]=useState("");
    const [job]=useState(()=>new AbortController());
    const [busy,wait]=useState(false);
    useEffect(()=>()=>job.abort(),[job]);
    const list=files.filter(f=>selected.includes(f.id));
    const total=list.reduce((n,f)=>n+f.size,0);
    async function run(){
        if(busy || total>24*1024*1024 || !total || list.length>20) return;
        wait(true);
        const data:Record<string,Uint8Array>={};
        const valid=()=>!job.signal.aborted && SelectedChannelStore.getChannelId()===channel && owner===UserStore.getCurrentUser()?.id;
        try{
            for(const f of list){
                if(!valid()) throw Error();
                data[f.id+"-"+f.filename.replace(/[\\/:]/g,"_")]=await readAttachment(f,24*1024*1024,job.signal);
            }
            if(!valid()) throw Error();
            saveFile(new File([new Uint8Array(zipSync(data,{level:0}))],"media.zip",{type:"application/zip"}));
            notify("Prepared archive");
        } catch {notify("Selection unavailable or channel changed.");}
        finally {wait(false);}
    }
    return <><p>Select up to 20 items and 24 MiB. Spoilers excluded.</p>
        {files.map(f=><label key={f.id} style={{display:"block"}}><input type="checkbox" disabled={busy} checked={selected.includes(f.id)}
            onChange={e=>set(e.target.checked?[...selected,f.id]:selected.filter(id=>id!==f.id))}/> {f.filename}</label>)}
        <Button disabled={busy || !total || total>24*1024*1024 || list.length>20} onClick={run}>Save ZIP ({Math.ceil(total/1024)} KiB)</Button>
        <p role="status">{status}</p></>;
}

export default definePlugin({
    name: "SaveVideos",
    description: "Review and save selected image and video attachments by one sender in the loaded channel history.",
    authors: [{ name: "nightcord", id: 0n }, { name: "HexCord", id: 0n }],
    tags: ["Media"],
    contextMenus:{ message(children,{message,channel}){
        if(!message?.author || !channel) return;
        children.push(<Menu.MenuItem id={key} label="Review loaded media from author" action={()=>{
            const owner=UserStore.getCurrentUser()?.id;
            if(!owner) return;
            const files=(MessageStore.getMessages(channel.id)?._array ?? []).filter(m=>!m.deleted && m.author?.id===message.author.id)
                .flatMap(m=>m.attachments ?? []).filter(f=>!f.spoiler && !f.filename.startsWith("SPOILER_") && attachmentUrl(f.url) && /\.(mp4|mov|webm|png|jpe?g|gif|webp)$/i.test(f.filename));
            openModal(props=><Modal {...props} title={files.length+" media files"}><Panel files={files} channel={channel.id} owner={owner}/></Modal>,{modalKey:key});
        }}/>);
    } },stop(){closeModal(key);}
});
