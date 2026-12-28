// SPDX-License-Identifier: GPL-3.0-or-later
// Adapted for HexCord from TestCord · src/testcordplugins/tiktokTTS/index.ts by VillainsRule and examplegit.
// Copyright (c) 2024–2026 Vendicated and contributors.
import definePlugin from "@utils/types";
import { Button } from "@components/Button";
import { Modal, openModal, closeModal, useState, TextInput, useEffect, useRef, Menu } from "@webpack/common";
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
async function allow(origin:string,name:string){
    if(IS_WEB || await VencordNative.csp.isDomainAllowed(origin,["connect-src"])) return "";
    const result=await VencordNative.csp.requestAddOverride(origin,["connect-src"],name);
    return result==="ok"?"Restart Discord to apply access to "+origin+".":"Permission not granted.";
}

export function chunks(value:string){
    const encoder=new TextEncoder();
    const result:string[]=[];
    let size=0,part="";
    if(!value.trim()||encoder.encode(value).length>2000) throw Error();
    for(const c of value){
        const bytes=encoder.encode(c).length;
        if(size+bytes>300){result.push(part);size=0;part="";}
        size+=bytes;
        part+=c;
    }
    return [...result,part];
}
function play(data:string,volume:number,signal:AbortSignal){
    return new Promise<void>((resolve,reject)=>{
        if(signal.aborted||data.length>5000000||!/^[\w+/=]+$/.test(data))return reject();
        const audio=new Audio("data:audio/mpeg;base64,"+data);
        audio.volume=volume;
        function stop(){
            signal.removeEventListener("abort",cancel);
            audio.onerror=audio.onended=null;
            audio.pause();
            audio.removeAttribute("src");
        }
        function cancel(){stop();reject();}
        signal.addEventListener("abort",cancel,{once:true});
        audio.onended=()=>{stop();resolve();};
        audio.onerror=cancel;
        audio.play().catch(cancel);
    });
}
function Panel({initial}:{initial:string}){
    const [text,type]=useState(initial);
    const [url,set]=useState("http://127.0.0.1:8080");
    const [voice,choose]=useState("en_us_001");
    const [volume,adjust]=useState(50);
    const {busy,run,status}=useJob();
    return <><p>Only use a trusted service. The reviewed text goes to its /api/generate endpoint. Close to stop playback.</p>
        <TextInput value={url} onChange={set} aria-label="TikTok TTS service origin"/>
        <TextInput value={voice} onChange={choose} aria-label="Voice ID"/>
        <textarea value={text} onChange={e=>type(e.currentTarget.value)} style={{width:"100%"}} rows={5} aria-label="Text for speech"/>
        <label>Volume <input type="range" min={0} max={100} value={volume} onChange={e=>adjust(+e.currentTarget.value)}/>{volume}%</label>
        <Button disabled={busy||!text.trim()} onClick={()=>run(async signal=>{
            const target=new URL(url);
            if(target.origin!==url.replace(/\/$/,"")||target.protocol!=="https:"&&target.hostname!=="127.0.0.1")return "Use an HTTPS origin or local 127.0.0.1 service.";
            const parts=chunks(text);
            if(target.hostname!=="127.0.0.1"){
                const notice=await allow(target.origin,"TiktokTTS");
                if(notice)return notice;
            }
            if(signal.aborted||!confirm("Send the previewed text to "+target.origin+" for speech synthesis?"))return "Cancelled.";
            for(const content of parts){
                const res=await fetch(target.origin+"/api/generate",{method:"POST",signal,credentials:"omit",redirect:"error",referrerPolicy:"no-referrer",
                    headers:{"Content-Type":"application/json"},body:JSON.stringify({text:content,voice,base64:true})});
                if(!res.ok)return "Speech service returned HTTP "+res.status;
                const body=(await res.text()).trim();
                await play(body.startsWith("{")?JSON.parse(body).data:body,volume/100,signal);
            }
            return "Finished.";
        })}>Read aloud</Button><p role="status">{status}</p></>;
}

const key="hc14-tiktoktts";
let enabled=false;
function close(){closeModal(key);}
function open(initial=""){
    if(!enabled) return;
    openModal(props=><Modal {...props} title="TiktokTTS" size="md"><Panel initial={initial}/></Modal>,{modalKey:key});
}
export default definePlugin({
    name:"TiktokTTS",
    description:"Review a message and read it aloud through a TikTok TTS compatible service you configure. Supports chunking and playback volume.",
    authors:[{name:"VillainsRule and examplegit",id:0n},{name:"HexCord",id:0n}],
    tags:["Chat", "Accessibility"],
    start(){enabled=true;},
    stop(){enabled=false;close();},
    flux:{LOGOUT:close},
    toolboxActions:{"TiktokTTS":()=>open()},
    settingsAboutComponent:()=> <Button disabled={!enabled} onClick={()=>open()}>Open TiktokTTS</Button>,
    contextMenus:{message(children,{message}){
        if(message.content) children.push(<Menu.MenuItem id={key} label="Review for TikTok speech" action={()=>open(message.content)}/>);
    }}
});
