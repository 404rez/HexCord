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
const prefs = {};
const notes = [];
let muted = false, badge, request, searchWindow;
const globals = {skipAnimation:false,assign(v){ Object.assign(this,v); }};
const common = {
    UserStore:{getCurrentUser:()=>({id:"self"})},
    PresenceStore:{getStatus:()=>"dnd"},
    SelectedChannelStore:{getChannelId:()=>"elsewhere"},
    UserGuildSettingsStore:{isGuildOrCategoryOrChannelMuted:()=>muted},
    RelationshipStore:{isBlockedOrIgnored:()=>false},
    ChannelStore:{getChannel:id=>({id})}, StreamerModeStore:{enabled:false}
};
const temp = Object.assign(new EventEmitter(),{
    setPermissionRequestHandler(fn){this.permission=fn;},
    setPermissionCheckHandler(fn){this.check=fn;},
    webRequest:{onBeforeRequest(fn){this.filter=fn;}},
    async clearStorageData(){this.cleared=true;}
});
class BrowserWindow extends EventEmitter {
    constructor(opts){
        super();
        this.options=opts;
        searchWindow=this;
        this.webContents=Object.assign(new EventEmitter(),{setWindowOpenHandler(fn){this.popup=fn;}});
    }
    async loadURL(url){this.url=url;}
    isDestroyed(){return !!this.dead;}
    show(){this.shown=true;}
    destroy(){this.dead=true;this.emit("closed");}
}
const imports = {
    "@webpack/common":common, "@components/Button":{}, "@api/PluginManager":{},
    "@api/Notifications":{showNotification:async note=>notes.push(note)},
    "@api/Badges":{addProfileBadge:b=>badge=b,removeProfileBadge:b=>{assert.equal(b,badge);badge=null;}},
    "@webpack":{findAll:fn=>[{Globals:globals,Springs:{}}].filter(fn)},
    "@api/Settings":{definePluginSettings:defs=>({store:Object.fromEntries(Object.entries(defs).map(([k,v])=>[k,v.default]))})},
    "@utils/types":{__esModule:true,default:p=>p,OptionType:{}},
    "../../main/settings":{RendererSettings:{store:{plugins:prefs}}},
    electron:{BrowserWindow,session:{fromPartition:(key,opts)=>{
        assert(key.startsWith("hc-search-"));assert.equal(opts.cache,false);return temp;
    }}},
    "node:crypto":require("node:crypto")
};
function load(plugin,native=false,extra={}){
    const module={exports:{}};
    const source=readFileSync(join(root,"src/userplugins",plugin,native?"native.ts":"index.tsx"),"utf8");
    const {code}=transformSync(source,{loader:"tsx",format:"cjs"});
    runInNewContext(code,{module,Buffer,URL,IS_WEB:true,AbortController,setTimeout,clearTimeout,document:{hasFocus:()=>false},
        require:id=>{assert(Object.hasOwn(imports,id),id);return imports[id];},...extra});
    return module.exports;
}
const {destination}=load("FileUpload");
assert.equal(destination("https://example.org/dav","a ?#.txt"),"https://example.org/dav/a%20%3F%23.txt");
for(const url of ["http://example.org","https://user@example.org","https://example.org/?token=test"])
    assert.throws(()=>destination(url,"file"));
assert.throws(()=>destination("https://example.org","../other"));
const {activity}=load("NavidromeRPC");
const rows=[{username:"other",title:"skip"},{username:"me",title:"example",artist:"artist",album:"album"}];
assert.equal(activity(rows,"me").state,"artist · album");
rows[1].minutesAgo=4;
assert.equal(activity(rows,"me"),null);
const {newer}=load("ArabicAutoUpdater");
assert(newer("1.10","1.3"));assert(!newer("1.2","1.3"));
const springs=load("Hisako").default;
springs.start();springs.start();assert(globals.skipAnimation);
springs.stop();assert(!globals.skipAnimation);
const priority=load("BypassStatus").default;
priority.settings.store.users="allowed";
priority.start();
const message={id:"1",channel_id:"a",author:{id:"allowed"},content:"private"};
const send=overrides=>priority.flux.MESSAGE_CREATE({message:{...message,...overrides}});
muted=true;send();muted=false;
send({flags:4096});send({author:{id:"other"}});
assert.equal(notes.length,0);
send();send();assert.equal(notes.length,1);assert(!notes[0].body.includes(message.content));
priority.stop();
const id="12345678901234567";
const labels=load("GlobalBadges",false,{fetch:async(url,opts)=>{
    assert(!url.includes(id));assert.equal(opts.credentials,"omit");
    return {ok:true,json:async()=>({users:{[id]:[{mod:"demo",tooltip:"Tester"},{mod:"vencord",tooltip:"Skipped"}]}})};
}}).default;
labels.start();await new Promise(setImmediate);
assert.equal(badge.getBadges({userId:id}).length,1);
labels.stop();assert.equal(badge,null);
let size=100;
const frame={url:"https://canary.discord.com/channels/@me"};
const sender=Object.assign(new EventEmitter(),{mainFrame:frame,id:1,isDestroyed:()=>false,
    session:{getCacheSize:()=>size,clearCache:async()=>{size=0;}}});
const event={sender,senderFrame:frame};
const cache=load("CacheResetButton",true);
await assert.rejects(cache.clear(event),/disabled/);
prefs.CacheResetButton={enabled:true};
await assert.rejects(cache.clear({...event,senderFrame:{...frame}}),/main frame/);
assert.equal(await cache.size(event),100);assert.equal(await cache.clear(event),0);
const search=load("PrivateSearchBrowser",true);
prefs.PrivateSearchBrowser={enabled:true};
await search.search(event,"qwant","a & b");
assert.equal(new URL(searchWindow.url).searchParams.get("q"),"a & b");
assert.equal(searchWindow.options.webPreferences.sandbox,true);
assert.equal(searchWindow.options.webPreferences.nodeIntegration,false);
assert.equal(searchWindow.webContents.popup().action,"deny");
assert.equal(temp.check(),false);
temp.webRequest.filter({url:"file:///example"},res=>assert(res.cancel));
search.close(event);assert(temp.cleared);assert.equal(sender.listenerCount("destroyed"),0);
const waka=load("Wakatime",true,{fetch:async(url,opts)=>{request=opts;return {ok:true};}});
prefs.Wakatime={enabled:true};
await assert.rejects(waka.heartbeat(event,"invalid","",""),/Invalid/);
await waka.heartbeat(event,"waka_example","","");
assert.equal(request.redirect,"error");assert(!request.body.includes("waka_example"));
assert.equal(JSON.parse(request.body).entity,"Discord");
console.log("1.3 local utilities, notifications, badge lifecycle, desktop IPC and privacy fixtures passed");
