/*
 * Vencord, a Discord client mod
 * Copyright (c) 2026 Vendicated and contributors
 * SPDX-License-Identifier: GPL-3.0-or-later
 */
// HexCord adaptation of TestCord src/testcordplugins/hevcFallback.desktop/index.tsx
import type { IpcMainInvokeEvent } from "electron";
import { RendererSettings } from "../../main/settings";

function check(event: IpcMainInvokeEvent, requireEnabled = true) {
    const { sender, senderFrame } = event;
    if (sender.isDestroyed() || !senderFrame || senderFrame !== sender.mainFrame ||
        !["https://discord.com", "https://canary.discord.com", "https://ptb.discord.com"].includes(new URL(senderFrame.url).origin))
        throw Error("Expected Discord main frame");
    if (requireEnabled && !RendererSettings.store.plugins?.HEVCFallback?.enabled) throw Error("Plugin disabled");
    return sender;
}
import { spawn } from "node:child_process";
import { existsSync } from "node:fs";
const tasks=new Map<number,()=>void>();
export function cancel(event:IpcMainInvokeEvent){tasks.get(check(event,false).id)?.();}
export async function convert(event:IpcMainInvokeEvent,input:ArrayBuffer){
    const sender=check(event);
    if(tasks.has(sender.id)||!(input instanceof ArrayBuffer)||input.byteLength>24*1024*1024)throw Error("Invalid input or busy");
    const bytes=Buffer.from(input);
    if(bytes.toString("ascii",4,8)!=="ftyp"||!bytes.includes("hvc1")&&!bytes.includes("hev1"))throw Error("Expected HEVC MP4 or MOV");
    const paths=process.platform==="win32"?["C:\\Program Files\\ffmpeg\\bin\\ffmpeg.exe"]:
        process.platform==="darwin"?["/opt/homebrew/bin/ffmpeg","/usr/local/bin/ffmpeg"]:["/usr/bin/ffmpeg","/usr/local/bin/ffmpeg"];
    const exe=paths.find(p=>existsSync(p));
    if(!exe)throw Error("Install FFmpeg first");
    return new Promise<ArrayBuffer>((resolve,reject)=>{
        const child=spawn(exe,["-nostdin","-loglevel","error","-max_alloc","67108864","-protocol_whitelist","pipe",
            "-f","mov","-threads","2","-c:v","hevc","-i","pipe:0","-t","120","-map","0:v:0","-map","0:a:0?",
            "-map_metadata","-1","-vf","scale=w=min(1280\\,iw):h=min(720\\,ih):force_original_aspect_ratio=decrease:force_divisible_by=2",
            "-c:v","libx264","-threads","2","-preset","veryfast","-pix_fmt","yuv420p","-c:a","aac","-ac","2",
            "-movflags","frag_keyframe+empty_moov","-f","mp4","pipe:1"],{windowsHide:true,stdio:["pipe","pipe","ignore"]});
        let size=0,ended=false;
        const chunks:Buffer[]=[];
        const timer=setTimeout(cancelJob,90000);
        function finish(ok:boolean){
            if(ended)return;
            ended=true;clearTimeout(timer);tasks.delete(sender.id);
            sender.removeListener("destroyed",cancelJob);
            sender.removeListener("render-process-gone",cancelJob);
            if(!ok||!size){reject(Error("HEVC conversion unavailable"));return;}
            resolve(Uint8Array.from(Buffer.concat(chunks)).buffer);
        }
        function cancelJob(){if(!ended){child.kill();finish(false);}}
        tasks.set(sender.id,cancelJob);
        sender.once("destroyed",cancelJob);
        sender.once("render-process-gone",cancelJob);
        child.once("error",cancelJob);
        child.stdin.on("error",cancelJob);
        child.stdout.on("error",cancelJob);
        child.stdout.on("data",(part:Buffer)=>{
            if(ended)return;
            if((size+=part.length)>32*1024*1024)return cancelJob();
            chunks.push(part);
        });
        child.once("close",status=>finish(status===0));
        child.stdin.end(bytes);
    });
}
