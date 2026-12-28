// SPDX-License-Identifier: GPL-3.0-or-later
// Adapted for HexCord from nightcord · src/nightcordplugins/qxChat/index.tsx by Nightcord User.
// Copyright (c) 2024–2026 Vendicated and contributors.
import { RendererSettings } from "../../main/settings";
import type { IpcMainInvokeEvent } from "electron";
function check(event:IpcMainInvokeEvent,cleanup=false){
    const {sender,senderFrame}=event;
    if(sender.isDestroyed()||!senderFrame||sender.mainFrame!==senderFrame||
        !["https://discord.com","https://canary.discord.com","https://ptb.discord.com"].includes(new URL(senderFrame.url).origin)) throw Error("Untrusted frame");
    if(!cleanup&&!RendererSettings.store.plugins?.QxChat?.enabled)throw Error("Plugin disabled");
    return sender;
}
import { BrowserWindow, session } from "electron";
import { randomUUID } from "node:crypto";
const windows=new Map<number,BrowserWindow>();
export function close(event:IpcMainInvokeEvent){
    const win=windows.get(check(event,true).id);
    if(win&&!win.isDestroyed())win.destroy();
}
export async function open(event:IpcMainInvokeEvent){
    const sender=check(event);
    const id=sender.id;
    const existing=windows.get(id);
    if(existing)return existing.focus();
    const temp=session.fromPartition("hc-qx-"+randomUUID(),{cache:false});
    temp.setPermissionCheckHandler(()=>false);
    temp.setPermissionRequestHandler((_contents,_permission,callback)=>callback(false));
    temp.on("will-download",e=>e.preventDefault());
    temp.webRequest.onBeforeRequest((req,done)=>{
        const page=new URL(req.url);
        done({cancel:req.resourceType==="mainFrame"?page.origin!=="https://qxch.at":!["https:","wss:","blob:","data:"].includes(page.protocol)});
    });
    const win=new BrowserWindow({width:980,height:740,show:false,autoHideMenuBar:true,
        webPreferences:{session:temp,nodeIntegration:false,contextIsolation:true,sandbox:true,webSecurity:true,webviewTag:false}});
    windows.set(id,win);
    win.webContents.setWindowOpenHandler(()=>({action:"deny"}));
    const dispose=()=>{if(!win.isDestroyed())win.destroy();};
    function navigation(event:Electron.WebContentsDidStartNavigationEventParams){
        if(event.isMainFrame&&!event.isSameDocument)dispose();
    }
    sender.once("destroyed",dispose);
    sender.once("render-process-gone",dispose);
    sender.on("did-start-navigation",navigation);
    win.once("closed",()=>{
        sender.removeListener("destroyed",dispose);
        sender.removeListener("render-process-gone",dispose);
        sender.removeListener("did-start-navigation",navigation);
        windows.delete(id);
        temp.webRequest.onBeforeRequest(null);
        void temp.clearStorageData().catch(()=>console.warn("Could not clear QxChat temporary storage"));
    });
    try{await win.loadURL("https://qxch.at/app/");if(!win.isDestroyed())win.show();}
    catch{dispose();throw Error("QxChat unavailable");}
}
