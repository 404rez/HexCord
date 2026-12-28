// SPDX-License-Identifier: GPL-3.0-or-later
// Adapted for HexCord from Illegalcord · src/illegalcordplugins/SecureZipper/index.tsx by irritably.
// Copyright (c) 2024–2026 Vendicated and contributors.
import { RendererSettings } from "../../main/settings";
import type { IpcMainInvokeEvent } from "electron";
function check(event:IpcMainInvokeEvent,cleanup=false){
    const {sender,senderFrame}=event;
    if(sender.isDestroyed()||!senderFrame||sender.mainFrame!==senderFrame||
        !["https://discord.com","https://canary.discord.com","https://ptb.discord.com"].includes(new URL(senderFrame.url).origin)) throw Error("Untrusted frame");
    if(!cleanup&&!RendererSettings.store.plugins?.SecureZipper?.enabled)throw Error("Plugin disabled");
    return sender;
}
import { spawn } from "node:child_process";
const jobs=new Map<number,AbortController>();
export function cancel(event:IpcMainInvokeEvent){
    jobs.get(check(event,true).id)?.abort();
}
async function run(event:IpcMainInvokeEvent,fn:(signal:AbortSignal)=>Promise<string>){
    const sender=check(event);
    const id=sender.id;
    if(jobs.has(id))throw Error("Already running");
    const job=new AbortController();
    jobs.set(id,job);
    const cancel=()=>job.abort();
    sender.once("destroyed",cancel);
    sender.once("render-process-gone",cancel);
    const timer=setTimeout(cancel,90000);
    try{return await fn(job.signal);}
    finally{
        clearTimeout(timer);
        sender.removeListener("destroyed",cancel);
        sender.removeListener("render-process-gone",cancel);
        jobs.delete(id);
    }
}
function execute(exe:string,args:string[],input:string,signal:AbortSignal,cwd?:string){
    return new Promise<string>((resolve,reject)=>{
        signal.throwIfAborted();
        const child=spawn(exe,args,{cwd,windowsHide:true,stdio:["pipe","pipe","ignore"]});
        const cancel=()=>{child.kill();};
        signal.addEventListener("abort",cancel,{once:true});
        let output="",failed=false;
        child.stdout.setEncoding("utf8");
        child.stdout.on("data",chunk=>{
            if(output.length+chunk.length>65536){failed=true;cancel();}
            else output+=chunk;
        });
        child.stdin.on("error",()=>{failed=true;});
        child.on("error",()=>{failed=true;});
        child.once("close",code=>{
            signal.removeEventListener("abort",cancel);
            if(code===0&&!failed&&!signal.aborted) resolve(output);
            else reject(Error("Local tool failed or timed out"));
        });
        child.stdin.end(input,"utf8");
    });
}
import { mkdtemp, writeFile, readFile, rm } from "node:fs/promises";
import { join } from "node:path";
import { tmpdir } from "node:os";
export async function pack(event:IpcMainInvokeEvent,name:string,bytes:Uint8Array,password:string){
    if(process.platform!=="win32"||typeof password!=="string"||!/^[!-~]{12,128}$/.test(password)||
        !(bytes instanceof Uint8Array)||!bytes.length||bytes.length>8*1024*1024||
        typeof name!=="string"||!/^[\p{L}\p{N}_][\p{L}\p{N}_. ()-]{0,119}$/u.test(name)||/[. ]$/.test(name)||
        /^(con|prn|aux|nul|com\d|lpt\d)(\.|$)/i.test(name))throw Error("Invalid input");
    return run(event,async signal=>{
        const dir=await mkdtemp(join(tmpdir(),"hc-archive-"));
        const archive=name.toLowerCase()==="result.7z"?"protected.7z":"result.7z";
        try{
            await writeFile(join(dir,name),bytes,{flag:"wx",mode:0o600});
            await execute("C:\\Program Files\\7-Zip\\7z.exe",["a","-t7z","-mx=3","-mhe=on","-p","--",archive,name],password+"\n"+password+"\n",signal,dir);
            const data=await readFile(join(dir,archive));
            if(!data.subarray(0,6).equals(Buffer.from("377abcaf271c","hex")))throw Error("Invalid archive");
            return data.toString("base64");
        }finally{await rm(dir,{recursive:true,force:true,maxRetries:3});}
    });
}
