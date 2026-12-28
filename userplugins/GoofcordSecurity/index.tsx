// HexCord adaptation of TestCord · src/testcordplugins/goofcordsec/index.tsx
/*
 * Vencord, a Discord client mod
 * Copyright (c) 2026 Vendicated and contributors
 * SPDX-License-Identifier: GPL-3.0-or-later
 */
import definePlugin, { OptionType } from "@utils/types";
import { definePluginSettings } from "@api/Settings";
const settings=definePluginSettings({
    trackers:{type:OptionType.BOOLEAN,default:true,description:"Block Sentry, Google Analytics, DoubleClick and Discord science events"},
    deny:{type:OptionType.STRING,default:"",description:"Additional blocked hostnames separated by commas"},
    allow:{type:OptionType.STRING,default:"",description:"Always allow these hostnames and subdomains"}
});
function matches(host:string,list:string){
    return list.toLowerCase().split(",").some(value=>{
        const rule=value.trim();
        return !!rule&&(host===rule||host.endsWith("."+rule));
    });
}
export function blocked(raw:string){
    let url:URL;
    try{url=new URL(raw,location.href);}catch{return false;}
    const host=url.hostname.replace(/\.$/,"");
    if(matches(host,settings.store.allow))return false;
    return matches(host,settings.store.deny)||settings.store.trackers&&(
        matches(host,"sentry.io,google-analytics.com,doubleclick.net")||
        matches(host,"discord.com")&&/^\/api\/(?:v\d+\/)?science\/?$/.test(url.pathname));
}
let restore:(()=>void)|undefined;
function install(){
    let active=true;
    const original=window.fetch;
    const send=XMLHttpRequest.prototype.open;
    const filter:typeof fetch=function(input,options){
        if(active&&blocked(input instanceof Request?input.url:String(input)))return Promise.reject(new TypeError("Blocked by GoofcordSecurity"));
        return original.call(window,input,options);
    };
    const open=new Proxy(send,{apply(target,ctx,args){
        if(active&&blocked(String(args[1])))throw new DOMException("Blocked by GoofcordSecurity","SecurityError");
        return Reflect.apply(target,ctx,args);
    }});
    window.fetch=filter;
    try{XMLHttpRequest.prototype.open=open;}catch(error){window.fetch=original;throw error;}
    restore=()=>{
        active=false;
        if(window.fetch===filter)window.fetch=original;
        if(XMLHttpRequest.prototype.open===open)XMLHttpRequest.prototype.open=send;
    };
}

export default definePlugin({
    name: "GoofcordSecurity",
    description: "Filter renderer fetch and XHR requests to analytics hosts and your own domain list. Allow exceptions per host.",
    authors: [{ name: "sirphantom89", id: 0n }, { name: "HexCord", id: 0n }],
    tags: ["Privacy"],
    settings,start:install,stop(){restore?.();restore=undefined;}
});
