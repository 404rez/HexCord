// SPDX-License-Identifier: GPL-3.0-or-later
// Adapted for HexCord from TestCord · src/testcordplugins/IGP/index.tsx by irritably.
// Copyright (c) 2024–2026 Vendicated and contributors.
import { RendererSettings } from "../../main/settings";
import type { IpcMainInvokeEvent } from "electron";
function check(event:IpcMainInvokeEvent,cleanup=false){
    const {sender,senderFrame}=event;
    if(sender.isDestroyed()||!senderFrame||sender.mainFrame!==senderFrame||
        !["https://discord.com","https://canary.discord.com","https://ptb.discord.com"].includes(new URL(senderFrame.url).origin)) throw Error("Untrusted frame");
    if(!cleanup&&!RendererSettings.store.plugins?.IGP?.enabled)throw Error("Plugin disabled");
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
import { dialog } from "electron";
import { existsSync } from "node:fs";
export async function convert(event:IpcMainInvokeEvent,text:string,fingerprint:string){
    if(process.platform!=="win32"||typeof text!=="string"||!text||text.length>16000||typeof fingerprint!=="string")throw Error("Invalid text");
    const decrypt=fingerprint==="";
    if(decrypt?!/^-----BEGIN PGP MESSAGE-----[\s\S]+-----END PGP MESSAGE-----$/.test(text):!/^[a-f0-9]{40}$/i.test(fingerprint))throw Error("Invalid message");
    return run(event,async signal=>{
        const exe=["C:\\Program Files\\GnuPG\\bin\\gpg.exe","C:\\Program Files (x86)\\GnuPG\\bin\\gpg.exe","C:\\Program Files\\Git\\usr\\bin\\gpg.exe"].find(p=>existsSync(p));
        if(!exe)throw Error("GnuPG unavailable");
        const decision=await dialog.showMessageBox({type:"question",buttons:["Cancel","Continue"],defaultId:0,cancelId:0,signal,
            message:decrypt?"Decrypt this OpenPGP message and return plaintext to Discord?":"Encrypt for "+fingerprint+"?",
            detail:"Only continue for a request you just started in HexCord. "+exe});
        if(decision.response!==1)throw Error("Cancelled");
        check(event);
        const args=["--no-options","--batch","--no-tty","--no-auto-key-retrieve","--disable-dirmngr","--max-output","65536"];
        return execute(exe,[...args,...(decrypt?["--decrypt"]:["--armor","--recipient",fingerprint,"--encrypt"])],text,signal);
    });
}
