// SPDX-License-Identifier: GPL-3.0-or-later
// Adapted for HexCord from TestCord · src/testcordplugins/WebhookSend/index.tsx by x2b.
// Copyright (c) 2024–2026 Vendicated and contributors.
import definePlugin from "@utils/types";
import { Button } from "@components/Button";
import { Modal, openModal, closeModal, useState, TextInput, useEffect, useRef } from "@webpack/common";
function useJob(){
    const task=useRef<AbortController|null>(null);
    const [status,report]=useState("");
    const [busy,wait]=useState(false);
    useEffect(()=>()=>task.current?.abort(),[]);
    async function run(work:(signal:AbortSignal)=>Promise<string>){
        if(!enabled || task.current) return;
        const controller=task.current=new AbortController();
        wait(true); report("Working…");
        try{
            const value=await work(AbortSignal.any([controller.signal,AbortSignal.timeout(90000)]));
            if(!controller.signal.aborted) report(value);
        }catch{report("Request failed. Check your input, connection and permissions.");}
        finally{task.current=null;wait(false);}
    }
    return {busy,run,status};
}

export function build(url:string,text:string,title:string,description:string,color:string){
    const match=/^https:\/\/discord\.com\/api\/(?:v10\/)?webhooks\/(\d{15,22})\/([A-Za-z0-9._-]{20,256})$/.exec(url);
    if(!match||!text.trim()&&!title.trim()&&!description.trim()||text.length>2000||title.length>256||description.length>4096||!/^#[\da-f]{6}$/i.test(color)) throw Error();
    return {id:match[1],url:url+"?wait=true",body:{content:text,allowed_mentions:{parse:[]},
        embeds:title||description?[{title:title||undefined,description:description||undefined,color:parseInt(color.slice(1),16)}]:[]}};
}
function Panel({initial}:{initial:string}){
    const [url,set]=useState("");
    const [text,type]=useState(initial);
    const [title,name]=useState("");
    const [description,describe]=useState("");
    const [color,tint]=useState("#8995b0");
    const {busy,run,status}=useJob();
    return <><p>Use a Discord webhook you manage. Its URL is used once. Mentions are suppressed.</p>
        <TextInput type="password" value={url} onChange={set} placeholder="https://discord.com/api/webhooks/…" aria-label="Webhook URL"/>
        <textarea aria-label="Message" value={text} onChange={e=>type(e.currentTarget.value)} maxLength={2000} rows={4} style={{width:"100%"}}/>
        <TextInput value={title} onChange={name} placeholder="Optional embed title" aria-label="Embed title"/>
        <textarea aria-label="Embed description" value={description} onChange={e=>describe(e.currentTarget.value)} maxLength={4096} rows={4} style={{width:"100%"}}/>
        <input type="color" aria-label="Embed accent" value={color} onChange={e=>tint(e.currentTarget.value)}/>
        <p>Preview</p><p style={{whiteSpace:"pre-wrap",overflowWrap:"anywhere"}}>{text}</p>
        {(title||description)&&<div style={{borderLeft:"4px solid "+color,padding:12,whiteSpace:"pre-wrap",overflowWrap:"anywhere"}}><strong>{title}</strong><p>{description}</p></div>}
        <Button disabled={busy||!url} onClick={()=>run(async signal=>{
            const post=build(url.trim(),text,title,description,color);
            if(!confirm("Publish this message to Discord webhook "+post.id+"?"))return "Cancelled.";
            set("");
            const response=await fetch(post.url,{method:"POST",signal,credentials:"omit",redirect:"error",referrerPolicy:"no-referrer",
                headers:{"Content-Type":"application/json"},body:JSON.stringify(post.body)});
            return response.ok?"Posted.":"Discord returned HTTP "+response.status;
        })}>Review and publish</Button><p role="status">{status}</p></>;
}

const key="hc14-webhooksend";
let enabled=false;
function close(){closeModal(key);}
function open(initial=""){
    if(!enabled) return;
    openModal(props=><Modal {...props} title="WebhookSend" size="md"><Panel initial={initial}/></Modal>,{modalKey:key});
}
export default definePlugin({
    name:"WebhookSend",
    description:"Compose and preview a single Discord webhook post with an embed. No saved destinations or mention notifications.",
    authors:[{name:"x2b",id:0n},{name:"HexCord",id:0n}],
    tags:["Chat", "Utility"],
    start(){enabled=true;},
    stop(){enabled=false;close();},
    flux:{LOGOUT:close},
    toolboxActions:{"WebhookSend":()=>open()},
    settingsAboutComponent:()=> <Button disabled={!enabled} onClick={()=>open()}>Open WebhookSend</Button>,

});
