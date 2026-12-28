/*
 * Vencord, a Discord client mod
 * Copyright (c) 2026 Vendicated and contributors
 * SPDX-License-Identifier: GPL-3.0-or-later
 */
// HexCord adaptation of TestCord src/testcordplugins/rpcMirror/index.tsx
import type { IpcMainInvokeEvent } from "electron";
import { RendererSettings } from "../../main/settings";

function check(event: IpcMainInvokeEvent, requireEnabled = true) {
    const { sender, senderFrame } = event;
    if (sender.isDestroyed() || !senderFrame || senderFrame !== sender.mainFrame ||
        !["https://discord.com", "https://canary.discord.com", "https://ptb.discord.com"].includes(new URL(senderFrame.url).origin))
        throw Error("Expected Discord main frame");
    if (requireEnabled && !RendererSettings.store.plugins?.RpcMirror?.enabled) throw Error("Plugin disabled");
    return sender;
}
import { DATA_DIR } from "../../main/utils/constants";
import { join } from "node:path";
import { readdirSync, writeFileSync, readFileSync, unlinkSync, lstatSync } from "node:fs";
import { sanitize } from "./activity";
const entries=new Map<number,{code:string;dispose:()=>void}>();
function path(code:string){
    if(typeof code!=="string"||!/^[a-f0-9]{16}$/.test(code))throw Error("Invalid session code");
    return join(DATA_DIR,"hc-mirror-"+code+".json");
}
export function prune(event:IpcMainInvokeEvent){
    check(event);
    const cutoff=Date.now()-60000;
    for(const name of readdirSync(DATA_DIR)){
        if(!/^hc-mirror-[a-f0-9]{16}\.json$/.test(name))continue;
        const file=join(DATA_DIR,name);
        try{
            const stat=lstatSync(file);
            if(!stat.isFile()||stat.size>4096||stat.mtimeMs>=cutoff)continue;
            const row=JSON.parse(readFileSync(file,"utf8"));
            if(Number.isFinite(row.time)&&row.time<cutoff&&sanitize(row.activity))unlinkSync(file);
        }catch(error){
            if((error as NodeJS.ErrnoException).code!=="ENOENT")console.warn("Could not prune expired activity");
        }
    }
}
export function clear(event:IpcMainInvokeEvent,code:string){
    const entry=entries.get(check(event,false).id);
    if(entry?.code===code)entry.dispose();
}
export function write(event:IpcMainInvokeEvent,code:string,value:unknown){
    const sender=check(event);
    const file=path(code);
    const activity=sanitize(value);
    if(!activity)throw Error("Unsupported activity");
    entries.get(sender.id)?.dispose();
    writeFileSync(file,JSON.stringify({activity,time:Date.now()}),{mode:0o600,flag:"wx"});
    const timer=setTimeout(dispose,18000);
    function dispose(){
        clearTimeout(timer);
        sender.removeListener("destroyed",dispose);
        sender.removeListener("render-process-gone",dispose);
        entries.delete(sender.id);
        try{unlinkSync(file);}catch(error){if((error as NodeJS.ErrnoException).code!=="ENOENT")console.warn("Could not remove temporary activity");}
    }
    entries.set(sender.id,{code,dispose});
    sender.once("destroyed",dispose);
    sender.once("render-process-gone",dispose);
}
export function read(event:IpcMainInvokeEvent,code:string){
    check(event);
    const file=path(code);
    try{
        const stat=lstatSync(file);
        if(!stat.isFile()||stat.size>4096)return null;
        const row=JSON.parse(readFileSync(file,"utf8"));
        return Number.isFinite(row.time)&&Math.abs(Date.now()-row.time)<18000?sanitize(row.activity):null;
    }catch(error){if((error as NodeJS.ErrnoException).code==="ENOENT"||error instanceof SyntaxError)return null;throw error;}
}
