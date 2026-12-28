// SPDX-License-Identifier: GPL-3.0-or-later
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { EventEmitter } from "node:events";
import { PassThrough } from "node:stream";
import { createRequire } from "node:module";
import { join,resolve } from "node:path";
import { runInNewContext } from "node:vm";

const root=resolve(process.argv[2]);
const require=createRequire(join(root,"package.json"));
const {transformSync}=require("esbuild");
const activities=[], external=[], actions=[], requests=[];
const prefs={};
let player={status:"Playing",name:"Sample",artist:"Example",album:"Record"};
const native={
    pluginHelpers:{MusicControls:{
        read:async(app,action)=>{actions.push([app,action]);return player;},
        release:async app=>actions.push([app,"release"])
    }},
    native:{openExternal:async url=>external.push(url)}
};
let helper,window;
const common={
    FluxDispatcher:{wait:fn=>fn(),dispatch:event=>activities.push(event)},
    UserStore:{getCurrentUser:()=>({id:"tester"})},
    showToast:()=>{}
};
const temp=Object.assign(new EventEmitter(),{
    setPermissionRequestHandler(fn){this.permission=fn;},
    setPermissionCheckHandler(fn){this.check=fn;},
    webRequest:{onBeforeRequest(fn){this.filter=fn;}},
    async clearStorageData(){this.cleared=true;}
});
class BrowserWindow extends EventEmitter {
    constructor(opts){
        super();window=this;this.opts=opts;
        this.webContents=Object.assign(new EventEmitter(),{setWindowOpenHandler(fn){this.popup=fn;}});
    }
    isDestroyed(){return !!this.dead;}
    destroy(){this.dead=true;this.emit("closed");}
    async loadURL(url){this.url=url;}
    show(){this.shown=true;}
}
const imports={
    "@utils/types":{__esModule:true,default:p=>p,OptionType:{}},
    "@api/Settings":{definePluginSettings:defs=>({store:Object.fromEntries(Object.entries(defs).map(([k,v])=>[k,v.options?.find(o=>o.default)?.value??v.default]))})},
    "@api/PluginManager":{isPluginEnabled:()=>true},
    "@main/settings":{RendererSettings:{store:{plugins:prefs}}},
    "@components/Button":{},
    "@webpack/common":common,
    "node:readline":require("node:readline"),
    "node:path":require("node:path"),
    "node:crypto":require("node:crypto"),
    electron:{BrowserWindow,session:{fromPartition:(key,opts)=>{
        assert(key.startsWith("hc-video-"));assert.equal(opts.cache,false);return temp;
    }}},
    "node:child_process":{spawn(path,args,options){
        assert(path.endsWith("powershell.exe"));assert.equal(options.windowsHide,true);
        assert(args.includes("-NonInteractive"));assert(args.at(-1).includes("GetCurrentSession"));
        helper=Object.assign(new EventEmitter(),{
            stdout:new PassThrough(),stdin:new PassThrough(),stderr:new PassThrough(),
            kill(){this.killed=true;}
        });
        return helper;
    }}
};
function load(name,file="index.tsx",extra={}){
    const module={exports:{}};
    const path=join("userplugins",name,file);
    const read=p=>readFileSync(p,"utf8").replaceAll("\r\n","\n");
    const source=read(join(root,"src",path));
    assert.equal(source,read(path));
    const {code}=transformSync(source,{loader:"tsx",format:"cjs"});
    runInNewContext(code,{module,URL,AbortController,AbortSignal,setTimeout,clearTimeout,IS_WEB:true,VencordNative:native,
        process:{env:{},platform:"win32"},require:id=>{assert(Object.hasOwn(imports,id),id);return imports[id];},...extra});
    return module.exports;
}
imports["../MusicControls/sessions"]=imports["./sessions"]=load("MusicControls","sessions.tsx");
const plugins=Object.fromEntries(Object.keys(JSON.parse(readFileSync("catalog/media14.json"))).map(name=>{
    const p=load(name).default;
    assert.equal(p.name,name);
    assert(!p.enabledByDefault&&!p.required);
    return [name,p];
}));
const {SteamStatusSync:steam,MusicControls:controls,AMRPCStatusDisplayType:display}=plugins;
const sync=value=>steam.flux.USER_SETTINGS_PROTO_UPDATE({settings:{proto:{status:{status:{value}}}}});
sync("idle");sync("idle");sync("invisible");sync("dnd");sync("unknown");
assert.deepEqual(external,["steam://friends/status/away","steam://friends/status/invisible"]);
steam.stop();sync("idle");assert.equal(external.length,3);
await controls.toolboxActions["Next media track"]();
assert.deepEqual(actions.at(-1),["MusicControls","next"]);controls.stop();
display.start();
for(const name of ["AppleMusicRichPresence","YMusicSync","SoundcloudRPC"]){
    const p=plugins[name];
    p.start();await new Promise(setImmediate);
    const entry=activities.at(-1);
    assert.equal(entry.socketId,"hc-"+name);
    assert.equal(entry.activity.state,"Example");
    assert.equal(entry.activity.status_display_type,name==="AppleMusicRichPresence"?2:0);
    p.stop();assert.equal(activities.at(-1).activity,null);
    assert.deepEqual(actions.at(-1),[name,"release"]);
}
display.stop();
const before=activities.length;
plugins.AppleMusicRichPresence.start();plugins.AppleMusicRichPresence.stop();
await new Promise(setImmediate);assert.equal(activities.length,before);
const rich=load("RichPresence","index.tsx",{fetch:async(url,opts)=>{
    assert.equal(opts.credentials,"omit");assert.equal(opts.redirect,"error");
    assert.equal(url,"https://api.stats.fm/api/v1/users/me/streams/current");
    return {ok:true,json:async()=>({item:{track:{name:"Sample"}}})};
}});
assert.equal(rich.activity({beatmap:{title:"Map",version:"Easy"}},true).state,"Easy");
await rich.connect(false,"me");assert.equal(activities.at(-1).activity.details,"Sample");
rich.default.stop();assert.equal(activities.at(-1).activity,null);
const frame={url:"https://canary.discord.com/channels/@me"};
const sender=Object.assign(new EventEmitter(),{mainFrame:frame,id:42,isDestroyed:()=>false});
const event={sender,senderFrame:frame};
const bridge=load("MusicControls","native.ts");
assert.throws(()=>bridge.read(event,"MusicControls","read"),/unavailable/);
prefs.MusicControls=prefs.AppleMusicRichPresence={enabled:true};
assert.throws(()=>bridge.read({...event,senderFrame:{...frame}},"MusicControls","read"),/Invalid/);
assert.throws(()=>bridge.read(event,"MusicControls","toggle\nnext"),/unavailable/);
assert.throws(()=>bridge.read(event,"AppleMusicRichPresence","next"),/unavailable/);
const a=bridge.read(event,"MusicControls","toggle");
const b=bridge.read(event,"AppleMusicRichPresence","read");
let input=""; for(let data;(data=helper.stdin.read())!==null;)input+=data.toString();
assert.equal(input,"MusicControls toggle\nAppleMusicRichPresence read\n");
helper.stdout.write('{"status":"Playing"}\n{"status":"Paused"}\n');
assert.equal((await a).status,"Playing");assert.equal((await b).status,"Paused");
bridge.release(event,"MusicControls");assert(!helper.killed);
bridge.release(event,"AppleMusicRichPresence");assert(helper.killed);
const friend=load("CrossPlatform","native.ts",{fetch:async(url,opts)=>{
    requests.push([url,opts]);return {ok:true,json:async()=>({response:{players:[{steamid:"12345678901234567",gameextrainfo:"Example"}]},
        success:true,session:{online:true,gameType:"Demo"}})};
}});
prefs.CrossPlatform={enabled:true};
const key="fake-example-not-a-secret";
assert.equal(await friend.check(event,true,"12345678901234567",key),"Example");
assert.equal(await friend.check(event,false,"0".repeat(32),key),"Demo");
await assert.rejects(friend.check(event,false,"invalid",key));
assert.equal(requests.length,2);
for(const [url,opts] of requests){assert(!url.includes(key));assert.equal(opts.redirect,"error");}
const {videoId}=load("YouTubePlayer");
assert.equal(videoId("https://youtu.be/0123456789A?ignored=yes"),"0123456789A");
assert.throws(()=>videoId("https://www.youtube.com.example.org/watch?v=0123456789A"));
const youtube=load("YouTubePlayer","native.ts");
prefs.YouTubePlayer={enabled:true};
await assert.rejects(youtube.play(event,"abc&test"));
await youtube.play(event,"0123456789A");
assert.equal(window.url,"https://www.youtube.com/watch?v=0123456789A");
assert(window.opts.webPreferences.sandbox&&!window.opts.webPreferences.nodeIntegration);
assert.equal(window.webContents.popup().action,"deny");
youtube.close(event);assert(temp.cleared);assert.equal(sender.listenerCount("destroyed"),0);
console.log("9 media plugins passed offline player, presence, IPC, status, lookup and lifecycle checks.");