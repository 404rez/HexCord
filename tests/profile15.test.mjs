// SPDX-License-Identifier: GPL-3.0-or-later
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { createRequire } from "node:module";
import { join, resolve } from "node:path";
import { runInNewContext } from "node:vm";

const base=resolve(process.argv[2]);
const require=createRequire(join(base,"package.json"));
const {transformSync}=require("esbuild");
const source=process.argv.includes("--source")?"userplugins":join(base,"src/userplugins");
const manifest=JSON.parse(readFileSync("catalog/profile15.json","utf8"));
let id="12345678901234567", initialized=false, standing=100, listener, timer, focused=true, style, onUser, request;
let history=[],rows=[],voice=null;
const toasts=[],calls=[];
const common={
    SafetyHubStore:{
        isInitialized:()=>initialized,getFetchError:()=>null,getAccountStanding:()=>({state:standing}),
        getClassifications:()=>rows,getIsDsaEligible:()=>true,getIsAppealEligible:()=>false,
        addChangeListener:fn=>listener=fn,removeChangeListener:fn=>{assert.equal(fn,listener);listener=null;}
    },
    UserStore:{getCurrentUser:()=>({id}),getUser:()=>({username:"Friend"}),
        addChangeListener:fn=>onUser=fn,removeChangeListener:fn=>{assert.equal(fn,onUser);onUser=null;}},
    StreamerModeStore:{enabled:false},showToast:t=>toasts.push(t.text),
    ChannelStore:{getChannel:key=>key?{id:key,name:key,guild_id:"g"}:null},
    VoiceStateStore:{getVoiceStateForUser:()=>({channelId:voice})},
    PresenceStore:{getStatus:()=>"online"},RelationshipStore:{isFriend:()=>true},
    PermissionStore:{can:()=>true},PermissionsBits:{},GuildStore:{getGuild:()=>({})},
    RestAPI:{patch:args=>calls.push(args)}, Menu:{MenuCheckboxItem:"checkbox"}
};
const imports={
    "@utils/types":Object.assign(p=>p,{OptionType:{}}),
    "@api/Settings":{definePluginSettings:defs=>({store:Object.fromEntries(Object.entries(defs).map(([k,v])=>[k,v.default??v.options?.find(o=>o.default)?.value]))})},
    "@api/DataStore":{update:async(_,fn)=>{history=fn(history);}},
    "@api/Badges":{},"@components/Button":{},"@webpack/common":common,"@api/UserSettings":{}
};
function load(name){
    const path=join(name,"index.tsx");
    const text=readFileSync(join(source,path),"utf8");
    assert.equal(text.replaceAll("\r\n","\n"),readFileSync(join("userplugins",path),"utf8").replaceAll("\r\n","\n"));
    const {code}=transformSync(text,{loader:"tsx",format:"cjs",jsxFactory:"jsx"});
    const module={exports:{}};
    runInNewContext(code,{module,AbortSignal,AbortController,document:{hasFocus:()=>focused,
        createElement:()=>({remove(){style=null;}}),head:{append:s=>style=s}},
        jsx:(tag,props)=>props,setInterval:fn=>timer=fn,clearInterval:()=>timer=null,
        fetch:async(url,options)=>{request={url,options};return {ok:true,json:async()=>({supporter:true})};},
        require:key=>{assert(Object.hasOwn(imports,key),key);return imports[key];}});
    const plugin=module.exports.default;
    assert.equal(name,plugin.name);
    assert(!plugin.required&&!plugin.enabledByDefault);
    return module.exports;
}
const entries=Object.fromEntries(Object.keys(manifest).map(name=>[name,load(name)]));
const {DsaWarnings:warning,KittyDeko:deko,SupportKittycord:support,UsageStats:usage}=entries;
warning.default.start();
assert.equal(warning.snapshot(),null);
initialized=true;listener();assert.equal(toasts.length,0);
standing=300;listener();listener();assert.equal(toasts.length,1);
common.StreamerModeStore.enabled=true;rows=[{id:"123"}];listener();assert.equal(toasts.length,1);
common.StreamerModeStore.enabled=false;id="23456789012345678";standing=100;listener();assert.equal(toasts.length,1);
warning.default.stop();assert.equal(listener,null);
usage.default.start();timer();focused=false;timer();usage.default.stop();assert.equal(timer,null);
assert.equal(history[0].starts,1);assert.equal(history[0].minutes,1);
for(let d=0;d<120;d++)history=usage.aggregate(history,String(d),true);
assert.equal(history.length,90);
assert.equal(Object.keys(history.at(-1)).sort().join(","),"day,minutes,starts,version");
deko.default.start();assert(style.textContent.includes(id));assert(style.textContent.includes("data:image/svg+xml"));
assert.equal(deko.rules(id,"stars","red;display:none",true),"");
id="34567890123456789";onUser();assert(style.textContent.includes(id));deko.default.stop();
assert.equal(onUser,null);assert.equal(style,null);
const signal=new AbortController().signal;
await assert.rejects(support.lookup(id,signal));
support.default.start();
await assert.rejects(support.lookup("45678901234567890",signal));
common.StreamerModeStore.enabled=true;await assert.rejects(support.lookup(id,signal));
common.StreamerModeStore.enabled=false;assert(!request);
assert.equal(await support.lookup(id,signal),"Supporter");
assert.equal(request.options.credentials,"omit");assert.equal(request.options.redirect,"error");assert(request.url.endsWith("/supporter?id="+id));
support.default.stop();
const colors=load("CustomUserColors");
assert(colors.paint("#123456,#654321").includes("linear-gradient"));assert(!colors.paint("#123456,red;display:none"));
assert.equal(load("CustomBadges").extras("x=Test|invalid|Y=Example").length,2);
assert.equal(load("LastOnline").ago(121*60000),"2h ago");
const status=load("StatusCycler").phrase("👩‍💻 Testing");
assert.equal(status.emojiName,"👩‍💻");assert.equal(status.text,"Testing");
const nick=load("AutoNickname").default;
nick.settings.store.targets[id+":g"]="";
for(const value of [null,"other","different"])nick.flux.GUILD_MEMBER_UPDATE({guildId:"g",userId:id,nick:value});
assert.equal(calls.length,1);assert.equal(calls[0].body.nick,"");
const notify=load("NotifyUserChanges");
const menu=[];
notify.default.contextMenus["user-context"](menu,{user:{id:"2"}});menu[0].action();
notify.default.settings.store.idle=false;notify.update("2","idle");assert.equal(toasts.length,1);
notify.default.settings.store.joins=false;voice="A";notify.update("2");assert.equal(toasts.length,1);
voice="B";notify.update("2");assert(toasts.at(-1).includes("moved to B"));
notify.default.stop();notify.update("2","offline");assert.equal(toasts.length,2);
console.log("Four profile plugins and six merged control sets passed local lifecycle, consent and state fixtures.");
