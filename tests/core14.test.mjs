// SPDX-License-Identifier: GPL-3.0-or-later
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { createRequire } from "node:module";
import { join, resolve } from "node:path";
import { runInNewContext } from "node:vm";
import { EventEmitter } from "node:events";

const root = resolve(process.argv[2]);
const require = createRequire(join(root, "package.json"));
const { transformSync } = require("esbuild");
const prefs=Object.fromEntries(Object.keys(JSON.parse(readFileSync("catalog/core14.json","utf8"))).map(n=>[n,{enabled:true}]));
const frame={url:"https://canary.discord.com/channels/@me"};
const logs=[];
const sender=Object.assign(new EventEmitter(),{mainFrame:frame,id:5,isDestroyed:()=>false,isFocused:()=>false,
    send:m=>logs.push(m),session:{clearHostResolverCache:async()=>{},clearCodeCaches:async()=>logs.push("code"),clearCache:async()=>logs.push("http")}});
const event={sender,senderFrame:frame};
const wrong={sender,senderFrame:{...frame}};
let win, navigation, ticker, memoryCalls=0, voice=null, streaming=null;
const temp=Object.assign(new EventEmitter(),{
    setPermissionRequestHandler(fn){this.permission=fn;},
    setPermissionCheckHandler(fn){this.check=fn;},
    webRequest:{onBeforeRequest(fn){this.filter=fn;}},
    async clearStorageData(){this.cleared=true;}
});
class BrowserWindow extends EventEmitter{
    constructor(options){
        super();this.options=options;win=this;
        this.webContents={setWindowOpenHandler:fn=>this.popup=fn};
    }
    isDestroyed(){return !!this.dead;}
    destroy(){this.dead=true;this.emit("closed");}
    async loadURL(url){this.url=url;}
    show(){this.shown=true;}
    focus(){this.focused=true;}
}
const app={configureHostResolver:opts=>logs.push(opts),getAppMetrics:()=>[{memory:{workingSetSize:1024*1024}}]};
const badges=new Set();
const common={
    RTCConnectionStore:{getState:()=>"DISCONNECTED"},
    ApplicationStreamingStore:{getCurrentUserActiveStream:()=>streaming},
    SelectedChannelStore:{getVoiceChannelId:()=>voice},
    UserStore:{getCurrentUser:()=>({id:"self"})},
    ChannelStore:{getChannel:id=>({id})},
    StreamerModeStore:{enabled:false,addChangeListener(){},removeChangeListener(){}},
    NavigationRouter:{transitionTo:path=>navigation=path},
    FluxDispatcher:{dispatch:e=>e.type}
};
const modules={
    "@api/PluginManager":{isPluginEnabled:()=>true},"@components/Button":{},
    "@api/Settings":{definePluginSettings:defs=>({store:Object.fromEntries(Object.entries(defs).map(([k,v])=>[k,v.default]))})},
    "@api/Badges":{BadgePosition:{},addProfileBadge:b=>badges.add(b),removeProfileBadge:b=>badges.delete(b)},
    "@webpack/common":common,"@webpack":{findStore:()=>null},"~plugins":{},
    "@utils/types":{__esModule:true,default:p=>p,OptionType:{}},
    "../../main/settings":{RendererSettings:{store:{plugins:prefs}}},
    electron:{app,BrowserWindow,session:{fromPartition:(key,opts)=>{
        assert(key.startsWith("hc-discord-"));assert.equal(opts.cache,false);return temp;
    }}},
    "node:crypto":require("node:crypto"),"node:os":{freemem:()=>5,totalmem:()=>100}
};
function load(plugin,native=false,extra={}){
    const module={exports:{}};
    const source=readFileSync(join(root,"src/userplugins",plugin,native?"native.ts":"index.tsx"),"utf8");
    const {code}=transformSync(source,{loader:"tsx",format:"cjs"});
    runInNewContext(code,{module,Buffer,URL,Request,DOMException,AbortController,performance,IS_WEB:false,
        require:id=>{assert(Object.hasOwn(modules,id),id);return modules[id];},...extra});
    return module.exports;
}
const dns=load("CustomDNS",true);
await assert.rejects(dns.apply(wrong,"quad9",""));
await assert.rejects(dns.apply(event,"custom","http://example.org/dns-query"));
await assert.rejects(dns.apply(event,"custom","https://user@example.org/dns-query"));
assert.equal(await dns.apply(event,"mullvad",""),"dns.mullvad.net");
assert.equal(logs.at(-1).secureDnsMode,"secure");
for(const profile of ["base","extended","family","all"])
    assert.equal(await dns.apply(event,profile,""),profile+".dns.mullvad.net");
const afterResolverChanges=logs.length;
const multi=load("MultiInstance",true);
await multi.windowAction(event,"A",false);
assert(win.shown&&win.options.webPreferences.sandbox&&!win.options.webPreferences.nodeIntegration);
assert.equal(win.url,"https://canary.discord.com/channels/@me");
assert.equal(temp.check(),false);assert.equal(win.popup().action,"deny");
temp.webRequest.filter({resourceType:"mainFrame",url:"https://example.org/"},r=>assert(r.cancel));
sender.emit("did-start-navigation",{isMainFrame:false,isSameDocument:false});
sender.emit("did-start-navigation",{isMainFrame:true,isSameDocument:true});
assert(!win.dead);assert.equal(logs.length,afterResolverChanges);
sender.emit("did-start-navigation",{isMainFrame:true,isSameDocument:false});
assert(win.dead&&temp.cleared);assert.equal(Object.keys(logs.at(-1)).length,0);
assert.equal(sender.listenerCount("destroyed"),0);
const cleaner=load("DiscordCleaner",true);
await cleaner.clean(event,true);assert.equal(logs.at(-1),"code");
prefs.DiscordCleaner.http=true;
await cleaner.clean(event,true);assert.equal(logs.at(-1),"http");
prefs.DiscordCleaner.enabled=false;
await assert.rejects(cleaner.clean(event,true),/disabled/);
const ram=load("RamOptimizer",true);
ram.release(event,false,2048,10);assert.equal(logs.at(-1),"http");
ram.release(event,false,768,10);assert.equal(logs.at(-1),"hexcord-release-memory");
assert(readFileSync(join(root,"dist/preload.js"),"utf8").includes("hexcord-release-memory"));
const doc={hidden:true,addEventListener(){},removeEventListener(){}};
const opt=load("RamOptimizer",false,{document:doc,VencordNative:{pluginHelpers:{RamOptimizer:{release:async()=>memoryCalls++}}},
    setInterval:fn=>ticker=fn,clearInterval:()=>ticker=null}).default;
opt.start();voice="a";await ticker();voice=null;streaming={};await ticker();assert.equal(memoryCalls,0);
streaming=null;await ticker();assert.equal(memoryCalls,1);opt.stop();assert.equal(ticker,null);
const winMock={fetch:async()=>true,focus(){}};
class XHR{open(){return true;}}
const fetchOriginal=winMock.fetch, openOriginal=XHR.prototype.open;
const firewall=load("GoofcordSecurity",false,{window:winMock,XMLHttpRequest:XHR,location:{href:frame.url}}).default;
firewall.start();
await assert.rejects(winMock.fetch("/api/v9/science"));
assert.throws(()=>new XHR().open("GET","https://example.sentry.io/test"));
assert(await winMock.fetch("https://notsentry.io/"));
firewall.settings.store.allow="sentry.io";
assert(new XHR().open("GET","https://example.sentry.io/test"));
firewall.stop();assert.equal(winMock.fetch,fetchOriginal);assert.equal(XHR.prototype.open,openOriginal);
let note,fallback=0;
class Notification{
    static permission="granted";
    constructor(title,opts){note=this;this.opts=opts;}
    close(){this.onclose?.();}
}
const pretty=load("PrettyNotifications",false,{window:winMock,Notification}).default;
const notify=pretty.wrapNotification(()=>fallback++);
const alert=()=>notify(null,"Title","private",{notif_type:"MESSAGE_CREATE",channel_id:"1",message_id:"2"});
pretty.start();alert();assert(!note.opts.body.includes("private"));note.onclick();assert.equal(navigation,"/channels/@me/1/2");
pretty.stop();alert();assert.equal(fallback,1);
const badge=load("KittycordBadges").default;
badge.start();assert(badges.size>=2);badge.stop();assert.equal(badges.size,0);
const profiler=load("TestcordHelper").default;
const dispatch=common.FluxDispatcher.dispatch;
profiler.start();assert.notEqual(common.FluxDispatcher.dispatch,dispatch);assert.equal(common.FluxDispatcher.dispatch({type:"READY"}),"READY");
profiler.stop();assert.equal(common.FluxDispatcher.dispatch,dispatch);
assert.equal(load("NightcordOfficialDM").textOnly("<p>Hello</p><img src=x>"),"Hello");
assert.equal(load("KittyInvites").ranking([{id:"12345678901234567",n:1},{id:"bad",n:2}]).length,1);
const traps=load("DisableClicktraps").default.patches[0].replacement;
assert.equal("clickTrap:x=!1,[a.b]:x".replace(traps.match,traps.replace),"clickTrap:x=!1,[a.b]:!1");
console.log("Core 1.4 lifecycle, resolver, isolation, memory, permission, notification and filter checks passed");
