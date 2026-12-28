// HexCord adaptation of TestCord · src/testcordplugins/hevcFallback.desktop/index.tsx
/*
 * Vencord, a Discord client mod
 * Copyright (c) 2026 Vendicated and contributors
 * SPDX-License-Identifier: GPL-3.0-or-later
 */
import definePlugin from "@utils/types";
import { Menu, Modal, openModal, closeModal, showToast } from "@webpack/common";
import type { PluginNative } from "@utils/types";
import { valid } from "../OpenInMpv/url";
const api=()=>VencordNative.pluginHelpers?.HEVCFallback as PluginNative<typeof import("./native")>|undefined;
const key="hc-hevc-fallback";
let job:AbortController|undefined;
let source:string|undefined;
function cancel(){
    job?.abort();job=undefined;
    void api()?.cancel().catch(()=>showToast({text:"Conversion will stop at timeout."}));
    closeModal(key);
    if(source)URL.revokeObjectURL(source);
    source=undefined;
}
async function convert(url:string){
    const client=api();
    if(!client)return showToast({text:"Desktop Discord required."});
    if(job||!valid(url)||!confirm("Convert this HEVC attachment locally with FFmpeg? Maximum 24 MiB, first two minutes."))return;
    cancel();
    const current=job=new AbortController();
    try{
        const res=await fetch(url,{credentials:"omit",redirect:"error",referrerPolicy:"no-referrer",signal:AbortSignal.any([current.signal,AbortSignal.timeout(30000)])});
        const limit=24*1024*1024;
        if(!res.ok||!res.body||Number(res.headers.get("content-length"))>limit)throw Error();
        const reader=res.body.getReader();
        const chunks:Uint8Array<ArrayBuffer>[]=[];
        let size=0;
        for(;;){
            const {done,value}=await reader.read();
            if(done)break;
            if((size+=value.length)>limit){await reader.cancel();throw Error();}
            chunks.push(new Uint8Array(value));
        }
        if(current.signal.aborted)return;
        const input=await new Blob(chunks).arrayBuffer();
        if(current.signal.aborted)return;
        const result=await client.convert(input);
        if(current.signal.aborted)return;
        const href=source=URL.createObjectURL(new Blob([result],{type:"video/mp4"}));
        openModal(props=><Modal {...props} title="HEVC conversion" size="lg">
            <video controls src={href} style={{width:"100%",maxHeight:"65vh"}}/>
        </Modal>,{modalKey:key,onCloseCallback(){URL.revokeObjectURL(href);if(source===href)source=undefined;}});
    }catch{if(!current.signal.aborted)showToast({text:"Could not convert. Check FFmpeg installation, file size and HEVC format."});}
    finally{if(job===current)job=undefined;}
}

export default definePlugin({
    name: "HEVCFallback",
    description: "Convert a fast-start HEVC MP4 or MOV attachment for local inline viewing using an installed FFmpeg. Up to 24 MiB and two minutes.",
    authors: [{ name: "x2b", id: 0n }, { name: "HexCord", id: 0n }],
    tags: ["Media"],
    contextMenus:{"message"(children,{message}){
        for(const a of message?.attachments??[]){
            if(!valid(a.url)||!/\.(mp4|mov|m4v)$/i.test(a.filename)||a.size>24*1024*1024)continue;
            children.push(<Menu.MenuItem key={a.id} id={"hc-hevc-"+a.id} label={"Convert HEVC · "+a.filename} action={()=>convert(a.url)}/>);
        }
    }},
    toolboxActions:{"Cancel HEVC conversion":cancel},
    stop:cancel,flux:{LOGOUT:cancel}
});
