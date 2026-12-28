// SPDX-License-Identifier: GPL-3.0-or-later
import { RendererSettings } from "../../main/settings";
import type { IpcMainInvokeEvent } from "electron";
function owner(event:IpcMainInvokeEvent,cleanup=false){
    const frame=event.senderFrame;
    if(!frame||event.sender.isDestroyed()||event.sender.mainFrame!==frame||
        !["https://discord.com","https://canary.discord.com","https://ptb.discord.com"].includes(new URL(frame.url).origin))
        throw Error("Discord main frame required");
    if(!cleanup&&!RendererSettings.store.plugins?.CustomDNS?.enabled) throw Error("Plugin disabled");
    return event.sender;
}
import { app, WebContents } from "electron";
let source:WebContents|undefined;
const resolvers = new Map([
    // Profile list from Nightcord SecureDNS and OpenCord MullvadDNS.
    ["base","https://base.dns.mullvad.net/dns-query"],["extended","https://extended.dns.mullvad.net/dns-query"],
    ["family","https://family.dns.mullvad.net/dns-query"],["all","https://all.dns.mullvad.net/dns-query"],
    ["quad9","https://dns.quad9.net/dns-query"],["sb","https://doh.dns.sb/dns-query"],
    ["mullvad","https://dns.mullvad.net/dns-query"],["adblock","https://adblock.dns.mullvad.net/dns-query"]
]);
function navigating(event:Electron.WebContentsDidStartNavigationEventParams){
    if(event.isMainFrame && !event.isSameDocument) release();
}
function release(){
    if(!source)return;
    app.configureHostResolver({});
    source.removeListener("destroyed",release);
    source.removeListener("render-process-gone",release);
    source.removeListener("did-start-navigation", navigating);
    source=undefined;
}
export async function reset(event:IpcMainInvokeEvent){
    const sender=owner(event,true);
    if(sender!==source)return;
    release();
    await sender.session.clearHostResolverCache();
}
export async function apply(event:IpcMainInvokeEvent,provider:string,custom:string){
    const sender=owner(event);
    if(source&&source!==sender)throw Error("Resolver in use");
    const address=provider==="custom"?custom:resolvers.get(provider);
    if(typeof address!=="string"||address.length>512)throw Error("Invalid DNS provider");
    const url=new URL(address);
    if(url.protocol!=="https:"||url.username||url.password||url.search||url.hash||url.pathname==="/")throw Error("Invalid HTTPS resolver");
    release();
    app.configureHostResolver({enableBuiltInResolver:true,secureDnsMode:"secure",secureDnsServers:[url.href]});
    source=sender;
    sender.once("destroyed",release);
    sender.once("render-process-gone",release);
    sender.on("did-start-navigation", navigating);
    try {await sender.session.clearHostResolverCache();}
    catch(error){release();throw error;}
    return url.host;
}
