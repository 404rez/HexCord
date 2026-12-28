// SPDX-License-Identifier: GPL-3.0-or-later
import { RendererSettings } from "../../main/settings";
import type { IpcMainInvokeEvent } from "electron";
const trusted = new Set(["https://discord.com","https://canary.discord.com","https://ptb.discord.com"]);
function owner(event:IpcMainInvokeEvent) {
    if(event.sender.isDestroyed() || !event.senderFrame || event.senderFrame!==event.sender.mainFrame ||
        !trusted.has(new URL(event.senderFrame.url).origin)) throw Error("Expected the Discord main frame");
    return event.sender;
}
import { BrowserWindow, session } from "electron";
import { randomUUID } from "node:crypto";

const windows=new Map<number,BrowserWindow>();
export function close(event:IpcMainInvokeEvent) {
    const win=windows.get(owner(event).id);
    if(win && !win.isDestroyed()) win.destroy();
}
export async function search(event:IpcMainInvokeEvent,engine:string,query:string) {
    if (!RendererSettings.store.plugins?.PrivateSearchBrowser?.enabled) throw Error("Plugin disabled");
    const source=owner(event);
    const id=source.id;
    if(typeof query!=="string" || query.length>1024) throw Error("Invalid search text");
    const providers=new Map([["qwant","https://www.qwant.com/"],["google","https://www.google.com/search"],
        ["brave","https://search.brave.com/search"],["bing","https://www.bing.com/search"]]);
    const page=new URL(providers.get(engine)??"https://duckduckgo.com/");
    if(query.trim()) page.searchParams.set("q",query.trim());
    close(event);
    const temp=session.fromPartition("hc-search-"+randomUUID(),{cache:false});
    temp.setPermissionCheckHandler(()=>false);
    temp.setPermissionRequestHandler((_contents,_permission,callback)=>callback(false));
    temp.on("will-download",e=>e.preventDefault());
    temp.webRequest.onBeforeRequest((req,done)=>done({cancel:!req.url.startsWith("https://")}));
    const win=new BrowserWindow({width:980,height:740,show:false,autoHideMenuBar:true,webPreferences:{
        session:temp,sandbox:true,nodeIntegration:false,contextIsolation:true,webSecurity:true,webviewTag:false,allowRunningInsecureContent:false
    }});
    windows.set(id,win);
    win.webContents.setWindowOpenHandler(()=>({action:"deny"}));
    win.webContents.on("will-navigate",(e,url)=>{if(!url.startsWith("https://")) e.preventDefault();});
    const dispose=()=>{if(!win.isDestroyed()) win.destroy();};
    source.once("destroyed",dispose);
    win.once("closed",()=>{
        source.removeListener("destroyed",dispose);
        if(windows.get(id)===win) windows.delete(id);
        temp.webRequest.onBeforeRequest(null);
        void temp.clearStorageData().catch(()=>undefined);
    });
    try {
        await win.loadURL(page.href);
        if(!win.isDestroyed()) win.show();
    } catch {dispose();throw Error("Search window unavailable");}
}
