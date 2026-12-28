// SPDX-License-Identifier: GPL-3.0-or-later
// Adapted for HexCord from TestCord · src/testcordplugins/AnonLi/index.tsx by irritably.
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

const origin="https://anon.li";
function base64(bytes:Uint8Array){
    return btoa(String.fromCharCode(...bytes)).replace(/\+/g,"-").replace(/\//g,"_").replace(/=+$/,"");
}
export async function upload(file:File,api:string,days:number,max:number,signal:AbortSignal){
    if(!file.size||file.size>16*1024*1024||!api||![1,3,7,30].includes(days)||!Number.isSafeInteger(max)||max<0) throw Error();
    const secret=crypto.getRandomValues(new Uint8Array(32));
    const key=await crypto.subtle.importKey("raw",secret,"AES-GCM",false,["encrypt"]);
    const titleIv=crypto.getRandomValues(new Uint8Array(12));
    const fileIv=crypto.getRandomValues(new Uint8Array(12));
    async function encrypt(base:Uint8Array,part:number,bytes:ArrayBuffer){
        const iv=base.slice();
        new DataView(iv.buffer).setUint32(8,part);
        return new Uint8Array(await crypto.subtle.encrypt({name:"AES-GCM",iv},key,bytes));
    }
    const name=new TextEncoder().encode(file.name).buffer;
    const encrypted=await encrypt(fileIv,0,await file.arrayBuffer());
    const options={signal,credentials:"omit",redirect:"error",referrerPolicy:"no-referrer"} as const;
    async function request(path:string,payload:object,method="POST"){
        const res=await fetch(origin+"/api/v1/drop"+path,{...options,method,headers:{"Content-Type":"application/json",Authorization:"Bearer "+api},body:JSON.stringify(payload)});
        if(!res.ok) throw Error();
        if(method==="PATCH") return;
        const json=await res.json();
        return json.data??json;
    }
    const drop=await request("",{iv:base64(titleIv),encryptedTitle:base64(await encrypt(titleIv,0xffffffff,name)),fileCount:1,expiry:days,...(max?{maxDownloads:max}:{})});
    const id=drop.drop_id??drop.dropId??drop.id;
    if(typeof id!=="string"||!/^[\w-]{1,128}$/.test(id))throw Error();
    const remote=await request("/"+id+"/file",{size:encrypted.length,chunkSize:encrypted.length,chunkCount:1,
        encryptedName:base64(await encrypt(fileIv,0xffffffff,name)),iv:base64(fileIv),mimeType:"application/octet-stream"});
    const fileId=remote.fileId??remote.id;
    const url=new URL(remote.uploadUrls["1"]);
    if(!fileId||url.protocol!=="https:"||url.username||url.password||url.port||
        !/(^|\.)(anon\.li|amazonaws\.com|r2\.cloudflarestorage\.com|backblazeb2\.com)$/.test(url.hostname))throw Error();
    if(signal.aborted)throw Error();
    const notice=await allow(url.origin,"AnonLi");
    if(notice)return notice+" Retry with a new drop after restart.";
    const response=await fetch(url.href,{...options,method:"PUT",body:encrypted});
    const etag=response.headers.get("ETag");
    if(!response.ok||!etag)throw Error();
    await request("/"+id+"?action=finish",{files:[{fileId,chunks:[{chunkIndex:0,etag}]}]},"PATCH");
    return origin+"/d/"+id+"#"+base64(secret);
}
function Panel({initial}:{initial:string}){
    const [file,pick]=useState<File>();
    const [secret,set]=useState(initial);
    const [days,expiry]=useState(1);
    const [count,limit]=useState("1");
    const {busy,run,status}=useJob();
    return <><p>Anyone with the complete link can open the file. Share it privately. Browser uploads require CORS and access to the storage host.</p>
        <input type="file" aria-label="File up to 16 MiB" onChange={e=>pick(e.currentTarget.files?.[0])}/>
        <TextInput type="password" value={secret} onChange={set} placeholder="Anon.li API key" aria-label="Anon.li API key"/>
        <div>{[1,3,7,30].map(d=><label key={d}><input type="radio" checked={days===d} onChange={()=>expiry(d)}/>{d}d </label>)}</div>
        <label>Downloads (0 for unlimited)<TextInput value={count} onChange={limit} aria-label="Download limit"/></label>
        <Button disabled={!file||busy} onClick={()=>run(async signal=>{
            set("");
            const notice=await allow(origin,"AnonLi");
            if(notice)return notice;
            if(!file||!secret.trim())return "Choose a file and enter the API key.";
            if(signal.aborted||!confirm("Upload "+file.name+" encrypted to Anon.li for "+days+" days?"))return "Cancelled.";
            return upload(file,secret.trim(),days,Number(count),signal);
        })}>Review upload</Button><p role="status" style={{userSelect:"text",overflowWrap:"anywhere"}}>{status}</p></>;
}

const key="hc14-anonli";
let enabled=false;
function close(){closeModal(key);}
function open(initial=""){
    if(!enabled) return;
    openModal(props=><Modal {...props} title="AnonLi" size="md"><Panel initial={initial}/></Modal>,{modalKey:key});
}
export default definePlugin({
    name:"AnonLi",
    description:"Encrypt a selected file locally and upload a single Anon.li Drop with expiry and download limits. Requires service access.",
    authors:[{name:"irritably",id:0n},{name:"HexCord",id:0n}],
    tags:["Chat", "Privacy"],
    start(){enabled=true;},
    stop(){enabled=false;close();},
    flux:{LOGOUT:close},
    toolboxActions:{"AnonLi":()=>open()},
    settingsAboutComponent:()=> <Button disabled={!enabled} onClick={()=>open()}>Open AnonLi</Button>,
    contextMenus:{"channel-attach"(children){
        children.push(<Menu.MenuItem id={key} label="Encrypted Anon.li Drop" action={()=>open()}/>);
    }}
});
