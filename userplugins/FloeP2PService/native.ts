// SPDX-License-Identifier: GPL-3.0-or-later
// Adapted from TestCord FloeP2PService by irritably. No executable downloads.
import { RendererSettings } from "../../main/settings";
import { BrowserWindow, dialog, IpcMainInvokeEvent } from "electron";
import { spawn, ChildProcess } from "node:child_process";
import { lstat } from "node:fs/promises";
import { isAbsolute } from "node:path";
function owner(event:IpcMainInvokeEvent,closing=false){
    const sender=event.sender, frame=event.senderFrame;
    if(sender.isDestroyed()||!frame||frame!==sender.mainFrame||
        !["https://discord.com","https://canary.discord.com","https://ptb.discord.com"].includes(new URL(frame.url).origin))
        throw Error("Discord main frame required");
    if(!closing&&!RendererSettings.store.plugins?.FloeP2PService?.enabled)throw Error("Plugin disabled");
    return sender;
}
type Session={child?:ChildProcess;message:string;close:()=>void};
const results=new WeakMap<Electron.WebContents,string>();
const jobs=new Map<number,Session>();
export function cancel(event:IpcMainInvokeEvent){const sender=owner(event,true);jobs.get(sender.id)?.close();results.delete(sender);}
export function status(event:IpcMainInvokeEvent){const sender=owner(event);return jobs.get(sender.id)?.message??results.get(sender)??"";}
export async function send(event:IpcMainInvokeEvent,folder:boolean){
    const sender=owner(event);
    const id=sender.id;
    const win=BrowserWindow.fromWebContents(sender);
    if(!win||jobs.has(id)||typeof folder!=="boolean")throw Error("Session unavailable");
    const file=process.platform==="win32"?"C:\\Program Files\\Floe\\floe.exe":"/usr/local/bin/floe";
    const job:Session={message:"Selecting…",close};
    results.delete(sender);
    jobs.set(id,job);
    let timer:ReturnType<typeof setTimeout>|undefined;
    function close(){
        if(jobs.get(id)!==job)return;
        jobs.delete(id);
        clearTimeout(timer);
        sender.removeListener("destroyed",close);
        sender.removeListener("render-process-gone",close);
        sender.removeListener("did-start-navigation",navigate);
        if(job.child?.exitCode===null&&!job.child.killed)job.child.kill();
    }
    function navigate(e:Electron.WebContentsDidStartNavigationEventParams){if(e.isMainFrame&&!e.isSameDocument)close();}
    sender.once("destroyed",close);
    sender.once("render-process-gone",close);
    sender.on("did-start-navigation",navigate);
    try{
        if(!(await lstat(file)).isFile())throw Error("Floe missing");
        const result=await dialog.showOpenDialog(win,{properties:[folder?"openDirectory":"openFile"]});
        const path=result.filePaths[0];
        if(result.canceled||!path||jobs.get(id)!==job){close();return "Cancelled";}
        const info=await lstat(path);
        if(!isAbsolute(path)||!(folder?info.isDirectory():info.isFile()))throw Error("Invalid selection");
        const confirm=await dialog.showMessageBox(win,{type:"warning",message:folder?"Share this entire folder with Floe?":"Share this file with Floe?",
            detail:path+"\nAnyone with the code may download this selection.",buttons:["Cancel","Share"],defaultId:0,cancelId:0});
        if(confirm.response!==1||jobs.get(id)!==job){close();return "Cancelled";}
        owner(event);
        job.message="Starting Floe…";
        const child=job.child=spawn(file,["send",path],{windowsHide:true,stdio:["ignore","pipe","pipe"]});
        let buffer="";
        function read(chunk:Buffer){
            if(jobs.get(id)!==job)return;
            buffer=(buffer+chunk.toString()).slice(-8192);
            const code=buffer.match(/(?:^|\n)\s*Code\s+([a-zA-Z0-9_-]{3,128})(?=\s)/)?.[1];
            if(code)job.message="Transfer code · "+code;
        }
        child.stdout?.on("data",read);
        child.stderr?.on("data",read);
        const done=(success:boolean)=>{
            if(jobs.get(id)!==job)return;
            close();
            results.set(sender,success?"Transfer finished.":"Transfer failed.");
        };
        child.once("error",()=>done(false));
        child.once("close",code=>done(code===0));
        timer=setTimeout(()=>done(false),3600000);
        return job.message;
    }catch{close();throw Error("Floe session unavailable");}
}
