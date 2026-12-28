// SPDX-License-Identifier: GPL-3.0-or-later
import { RendererSettings } from "../../main/settings";
import type { IpcMainInvokeEvent } from "electron";
function owner(event:IpcMainInvokeEvent,cleanup=false){
    const frame=event.senderFrame;
    if(!frame||event.sender.isDestroyed()||event.sender.mainFrame!==frame||
        !["https://discord.com","https://canary.discord.com","https://ptb.discord.com"].includes(new URL(frame.url).origin))
        throw Error("Discord main frame required");
    if(!cleanup&&!RendererSettings.store.plugins?.MultiInstance?.enabled) throw Error("Plugin disabled");
    return event.sender;
}
import { BrowserWindow, session } from "electron";
import { randomUUID } from "node:crypto";
const groups=new Map<number,Map<string,BrowserWindow>>();
export function closeAll(event:IpcMainInvokeEvent){
    const windows=groups.get(owner(event,true).id);
    if(windows) for(const win of windows.values()) if(!win.isDestroyed())win.destroy();
}
export async function windowAction(event:IpcMainInvokeEvent,name:string,close:boolean){
    const sender=owner(event);
    const id=sender.id;
    if(typeof name!=="string"||!name.trim()||name.length>60)throw Error("Invalid label");
    const windows=groups.get(id)??new Map<string,BrowserWindow>();
    const existing=windows.get(name);
    if(close){existing?.destroy();return;}
    if(existing){existing.focus();return;}
    if(windows.size>=3)throw Error("Close another window first");
    const origin=new URL(sender.mainFrame.url).origin;
    const temp=session.fromPartition("hc-discord-"+randomUUID(),{cache:false});
    temp.setPermissionCheckHandler(()=>false);
    temp.setPermissionRequestHandler((_contents,_permission,callback)=>callback(false));
    temp.on("will-download",e=>e.preventDefault());
    temp.webRequest.onBeforeRequest((req,done)=>{
        const page=new URL(req.url);
        done({cancel:req.resourceType==="mainFrame"?page.origin!==origin:!["https:","wss:","blob:","data:"].includes(page.protocol)});
    });
    const win=new BrowserWindow({width:1100,height:760,show:false,autoHideMenuBar:true,
        webPreferences:{session:temp,nodeIntegration:false,contextIsolation:true,sandbox:true,webSecurity:true,webviewTag:false}});
    groups.set(id,windows);
    windows.set(name,win);
    win.webContents.setWindowOpenHandler(()=>({action:"deny"}));
    const dispose=()=>{if(!win.isDestroyed())win.destroy();};
    function navigating(event:Electron.WebContentsDidStartNavigationEventParams){
        if(event.isMainFrame && !event.isSameDocument) dispose();
    }
    sender.once("destroyed",dispose);
    sender.once("render-process-gone",dispose);
    sender.on("did-start-navigation", navigating);
    win.once("closed",()=>{
        sender.removeListener("destroyed",dispose);
        sender.removeListener("render-process-gone",dispose);
        sender.removeListener("did-start-navigation", navigating);
        windows.delete(name);
        if(!windows.size)groups.delete(id);
        temp.webRequest.onBeforeRequest(null);
        void temp.clearStorageData().catch(()=>console.warn("Could not clear temporary Discord storage"));
    });
    try{await win.loadURL(origin+"/channels/@me");if(!win.isDestroyed())win.show();}
    catch{dispose();throw Error("Could not open Discord");}
}
