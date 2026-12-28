// SPDX-License-Identifier: GPL-3.0-or-later
import assert from "node:assert/strict";
import { writeFileSync, utimesSync, readFileSync, mkdtempSync, readdirSync, rmdirSync } from "node:fs";
import { tmpdir } from "node:os";
import { EventEmitter } from "node:events";
import { createRequire } from "node:module";
import { join, resolve } from "node:path";
import { runInNewContext } from "node:vm";

const base=resolve(process.argv[2]);
const require=createRequire(join(base,"package.json"));
const {transformSync}=require("esbuild");
const additions=JSON.parse(readFileSync("catalog/media15.json","utf8"));
const read=f=>readFileSync(f,"utf8").replaceAll("\r\n","\n");
const dir=mkdtempSync(join(tmpdir(),"hc-media15-"));
const permissions=Object.fromEntries(Object.keys(additions).map(n=>[n,{enabled:true}]));
let child,params,spawned,activeTrack,listener,tones=0;
const volumes={target:100,other:50};
const channel={id:"room",type:2};
let gain=true;
const connection={
    context:"default", setNoiseCancellation(){},setEchoCancellation(){},setNoiseSuppression(){},
    getConnectionTransportOptions:()=>({automaticGainControl:{enabled:gain}}),
    setAutomaticGainControl:opts=>gain=opts.enabled
};
const common={
    Menu:{},showToast(){},
    ChannelStore:{getChannel:()=>channel},
    SelectedChannelStore:{getVoiceChannelId:()=>channel.id},
    VoiceStateStore:{getVoiceStatesForChannel:()=>({target:{userId:"target",selfVideo:true},other:{userId:"other",selfVideo:false}}),
        getVoiceStateForUser:()=>({channelId:channel.id})},
    MediaEngineStore:{getLocalVolume:id=>volumes[id],getEchoCancellation:()=>true,getNoiseCancellation:()=>false,
        getNoiseSuppression:()=>false,getMediaEngine:()=>({connections:[connection]})},
    UserStore:{getCurrentUser:()=>({id:"self"})},
    FluxDispatcher:{wait:fn=>fn(),dispatch:e=>activeTrack=e.activity}
};
const modules={
    "@api/Settings":{definePluginSettings:defs=>({store:Object.fromEntries(Object.entries(defs).map(([k,v])=>[k,v.default]))})},
    "@api/PluginManager":{isPluginEnabled:n=>!!permissions[n]?.enabled},
    "@webpack/common":common,"@webpack":{findByPropsLazy:()=>({setLocalVolume:(id,v)=>volumes[id]=v})},
    "@utils/types":{__esModule:true,default:p=>p,OptionType:{}},
    "@components/Button":{},"@utils/discord":{getIntlMessage:k=>k},
    "@components/Icons":{},"@utils/Logger":{Logger:class{}},"@utils/misc":{},"@utils/web":{},
    "fflate":require("fflate"),"p-limit":require("p-limit"),
    "@plugins/spotifyControls/SpotifyStore":{SpotifyStore:{track:{id:"local-test",name:"Sample",artists:[]},isPlaying:true,
        addChangeListener:fn=>listener=fn,removeChangeListener:()=>listener=null}},
    "../../main/settings":{RendererSettings:{store:{plugins:permissions}}},
    "../../main/utils/constants":{DATA_DIR:dir},
    "node:fs":{...require("node:fs"),existsSync:()=>true},
    "node:path":require("node:path"),
    "node:child_process":{spawn:(exe,args)=>{
        params=args;spawned=exe;
        child=Object.assign(new EventEmitter(),{unref(){},kill(){this.killed=true;},
            stdin:Object.assign(new EventEmitter(),{end(){}}),stdout:new EventEmitter()});
        return child;
    }}
};
function load(name,file="index.tsx"){
    const path="userplugins/"+name+"/"+file;
    const source=read(path);
    if(!process.argv.includes("--source")) assert.equal(read(join(base,"src",path)),source,path);
    const {code}=transformSync(source,{format:"cjs",loader:"tsx"});
    const module={exports:{}};
    const React={createElement:(component,props,...children)=>({component,props,children})};
    class AudioContext{
        createOscillator(){return {frequency:{},connect:v=>v,start:()=>tones++,stop(){}};}
        createGain(){return {gain:{exponentialRampToValueAtTime(){}},connect(){}};}
        close(){}
    }
    runInNewContext(code,{URL,React,AudioContext,module,setTimeout,clearTimeout,ArrayBuffer,Buffer,process:{platform:"win32"},
        require:id=>{assert(Object.hasOwn(modules,id),id);return modules[id];}});
    return module.exports;
}
modules["./url"]=load("ExternalPlayer","url.ts");
modules["./activity"]=load("RpcMirror","activity.ts");
modules["../OpenInMpv/url"]=load("OpenInMpv","url.ts");
for(const [name] of Object.entries(additions)){
    const plugin=load(name).default;
    assert.equal(plugin.name,name);assert(!plugin.required&&!plugin.enabledByDefault);
}
const frame={url:"https://canary.discord.com/channels/@me"};
const sender=Object.assign(new EventEmitter(),{id:3,mainFrame:frame,isDestroyed:()=>false});
const event={sender,senderFrame:frame};
const wrong={sender,senderFrame:{...frame}};
const mirror=load("RpcMirror","native.ts");
const token="abcdef0123456789";
assert.throws(()=>mirror.read(wrong,token));
assert.throws(()=>mirror.read(event,"../file"));
const sample={type:2,application_id:"123",name:"Player",state:"Example",secrets:{join:"sensitive"},buttons:["button"]};
try{
    const expired=join(dir,"hc-mirror-"+token+".json");
    writeFileSync(expired,JSON.stringify({time:1,activity:sample}));
    utimesSync(expired,1,1);
    assert.throws(()=>mirror.prune(wrong));
    mirror.prune(event);
    assert.equal(readdirSync(dir).length,0);
    mirror.write(event,token,sample);
    mirror.prune(event);
    assert.equal(readdirSync(dir).length,1);
    const activity=mirror.read(event,token);
    assert.equal(activity.state,"Example");assert(!activity.secrets&&!activity.buttons);
    sender.emit("render-process-gone");
    assert.equal(mirror.read(event,token),null);
    assert.equal(sender.listenerCount("destroyed"),0);
}finally{mirror.clear(event,token);rmdirSync(dir);}
const player=load("ExternalPlayer","native.ts");
const url="https://cdn.discordapp.com/attachments/11/22/recording.wav?ex=example";
await assert.rejects(player.play(wrong,url,"vlc",false));
await assert.rejects(player.play(event,"https://other.invalid/demo.mp4","vlc",false));
await assert.rejects(player.play(event,url,"command",false));
const launched=player.play(event,url,"vlc",false);
assert(spawned.endsWith("vlc.exe"));assert.equal(params.at(-1),url);assert.equal(params.at(-2),"--");
child.emit("spawn");await launched;
const hevc=load("HEVCFallback","native.ts");
const input=new TextEncoder().encode("0000ftyp....hvc1").buffer;
await assert.rejects(hevc.convert(wrong,input));
await assert.rejects(hevc.convert(event,new ArrayBuffer(16)));
const pending=hevc.convert(event,input);
assert(spawned.endsWith("ffmpeg.exe"));assert.equal(params[params.indexOf("-protocol_whitelist")+1],"pipe");
await assert.rejects(hevc.convert(event,input));hevc.cancel(event);
await assert.rejects(pending);assert(child.killed);
const transcode=hevc.convert(event,input);
child.stdout.emit("data",Buffer.from("bytes"));child.emit("close",0);
assert.equal((await transcode).byteLength,5);
const song=load("SongSpotlight");
const track="https://open.spotify.com/track/"+"a".repeat(22);
assert.deepEqual([...song.links(track+"?si=example "+track+" https://open.spotify.com.other.invalid/track/1")],[track]);
const clips=load("ClipsEnhancements").default;
clips.settings.store.clipLength=11;assert(clips.patchTimeslots([]).some(t=>t.value===660000));
clips.settings.store.clipLength=31;assert(!clips.patchTimeslots([]).some(t=>t.value===1860000));
const custom=load("CustomStream");
custom.default.settings.store.slides={work:["a","b"]};
assert.equal(custom.moveSlide("work",0,1),1);assert.equal(custom.default.settings.store.slides.work[0],"b");
const solo=load("SoloAudio").default;
solo.settings.store.boost=125;
const menu=[];solo.contextMenus["user-context"](menu,{user:{id:"target"}});menu[0].props.action();
assert.deepEqual(volumes,{target:125,other:5});solo.stop();assert.deepEqual(volumes,{target:100,other:50});
const mic=load("MicPro").default;
mic.settings.store.disableGain=true;mic.start();Object.values(mic.toolboxActions)[0]();assert(!gain);mic.stop();assert(gain);
const camera=load("VideoStartNotifier").default;
camera.start();camera.settings.store.stops=false;
for(const selfVideo of [undefined,false,true]) camera.flux.VOICE_STATE_UPDATES({voiceStates:[{channelId:"room",userId:"target",selfVideo}]});
assert.equal(tones,1);camera.stop();
const spotify=load("SpotifyStatus").default;
spotify.start();assert(activeTrack);Object.values(spotify.toolboxActions)[0]();assert.equal(activeTrack,null);
spotify.stop();assert.equal(listener,null);
const downloads=load("DownloadAllAttachments").default;
const message={id:"1",attachments:[{filename:"demo.png",content_type:"image/png"}]};
downloads.settings.store.popover=false;assert.equal(downloads.messagePopoverButton.render(message),null);
const rows=[];downloads.contextMenus.message(rows,{message});assert.equal(rows.length,1);
const tiles=load("HyprTiles").default;
tiles.toolboxActions["Toggle tiled auto layout"]();assert(tiles.settings.store.autoLayout);
console.log("4 media ports and 8 existing plugin integrations passed offline fixtures.");
