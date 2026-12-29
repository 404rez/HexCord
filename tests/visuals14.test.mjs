// SPDX-License-Identifier: GPL-3.0-or-later
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { EventEmitter } from "node:events";
import { createRequire } from "node:module";
import { join, resolve, win32 } from "node:path";
import { runInNewContext } from "node:vm";

const root = resolve(process.argv[2]);
const require = createRequire(join(root, "package.json"));
const { transformSync } = require("esbuild");
const files = process.argv.includes("--source") ? "userplugins" : join(root, "src/userplugins");
const manifest = JSON.parse(readFileSync("catalog/visuals14.json"));
const prefs = Object.fromEntries(Object.keys(manifest).map(name => [name, { enabled: true }]));
const native = { plugins: {} };
const frame = { url: "https://canary.discord.com/channels/@me" };
const sender = Object.assign(new EventEmitter(), { mainFrame: frame, id: 9, isDestroyed: () => false });
const event = { senderFrame: frame, sender };
const bad = { senderFrame: { ...frame }, sender };
let buttons = [], channel = "chat", resets = 0, rate;
const win = { setThumbarButtons(b) { buttons = b; return true; }, isDestroyed: () => false };
const voice = { context: "default", conn: { setTransportOptions(opts) { rate = opts.encodingVoiceBitRate; } } };
const engine = { reconfigure: () => resets++, emitter: new EventEmitter(), eachConnection: fn => fn(voice) };
const common = {
    MediaEngineStore: { getMediaEngine: () => engine }, SelectedChannelStore: { getVoiceChannelId: () => channel },
    showToast: () => {}, UserStore: { getCurrentUser: () => ({ id:"self" }), getUser: () => ({ username:"Tester" }) },
    StreamerModeStore: { enabled:false }, GuildMemberStore: {},
    VoiceStateStore: { getVoiceStatesForChannel: () => ({ self:{userId:"self",selfMute:true} }) }
};
const processMock = { platform: "win32", execPath: "C:\\Test\\DiscordCanary.exe" };
const base = "381b4222-f694-41f0-9685-ff5bb260df2e";
let active = base, row = "", operations = 0;
const run = async (exe,args,opts) => {
    assert.equal(opts.windowsHide,true);
    operations++;
    if (exe.endsWith("powercfg.exe")) {
        if(args[0] === "/getactivescheme") return {stdout:"GUID "+active};
        assert.equal(args[0],"/setactive");
        active=args[1];
    } else {
        assert(exe.endsWith("reg.exe"));
        if(args[0] === "query") return {stdout:row};
        assert.equal(args[3], processMock.execPath);
        row = args[0] === "delete" ? "" : args[3]+"    REG_SZ    "+args[7];
    }
    return {stdout:""};
};
const libs = {
    "@utils/types": { __esModule:true,default:p=>p, OptionType:{} },
    "@api/Settings": { definePluginSettings: defs=>({store:Object.fromEntries(Object.entries(defs).map(([k,v])=>[k,v.default ?? v.options?.find(o=>o.default)?.value]))}) },
    "@api/UserSettings": {}, "@api/PluginManager": {}, "@components/Button": {}, "@utils/web": {}, "@utils/discord": {},
    "@webpack/common":common, "@webpack":{ findByPropsLazy:()=>({getRunningGames:()=>[]}) },
    "../../main/settings":{ RendererSettings:{store:{plugins:prefs}},NativeSettings:{store:native} },
    "node:util":{promisify:fn=>fn}, "node:path":win32, "node:child_process":{execFile:run},
    electron:{ BrowserWindow:{ fromWebContents:()=>win },nativeImage:{ createFromBitmap:b=>b } }
};
function load(name, file="index.tsx", extra={}) {
    const source=readFileSync(join(files,name,file),"utf8");
    const {code}=transformSync(source + (name==="OrbolayBridge" ? "\nexport {connect};" : ""),{loader:"tsx",format:"cjs"});
    const module={exports:{}};
    runInNewContext(code,{module,Buffer,URL,AbortController,AbortSignal,setTimeout,clearTimeout,queueMicrotask,
        process:processMock,require:id=>{assert(Object.hasOwn(libs,id),id);return libs[id];},...extra});
    return module.exports;
}
libs["./url"]=load("OpenInMpv","url.ts");
const plugins=Object.fromEntries(Object.keys(manifest).map(name=>[name,load(name).default]));
for (const [name, plugin] of Object.entries(plugins)) {
    assert.equal(plugin.name,name);
    assert(!plugin.required && !plugin.enabledByDefault);
}
const mic=plugins.BetterMicrophone;
const original=voice.conn.setTransportOptions;
mic.start();
voice.conn.setTransportOptions({ encodingVoiceBitRate:64000 });
assert.equal(rate,32000);
voice.conn.setTransportOptions({ encodingVoiceBitRate:8000 });
assert.equal(rate,8000);
mic.stop();
assert.equal(voice.conn.setTransportOptions,original);
assert.equal(engine.emitter.listenerCount("connection"),0);
const screen=plugins.FixScreenshare;
screen.start();
const refresh=Object.values(screen.toolboxActions)[0];
await refresh();
assert.equal(resets,0);
channel=null;
await refresh();
screen.stop();
await refresh();
assert.equal(resets,1);
const patch=plugins.EnableStereo.patches[0].replacement;
assert.equal("pacsize:960,channels:1,rate:64e3".replace(patch.match,patch.replace),'pacsize:960,channels:2,params:{stereo:"1"},rate:64e3');
assert.equal("channels:1,rate:48000".replace(patch.match,patch.replace),"channels:1,rate:48000");
for (const hostname of ["canary.discord.com","discord.com","ptb.discord.com"]) {
    const p=load("EnableStereo","index.tsx",{IS_DISCORD_DESKTOP:true,location:{hostname}}).default;
    assert.equal(p.enabledByDefault,false);
    const browser=load("EnableStereo","index.tsx",{IS_DISCORD_DESKTOP:false,location:{hostname}}).default;
    assert.equal(browser.enabledByDefault,false);
}
const {sourceURL}=load("ThemeStore");
assert.equal(sourceURL("https://github.com/x/y/blob/main/a.css"),"https://raw.githubusercontent.com/x/y/main/a.css");
assert.equal(sourceURL("https://github.com.evil.example/a.css"),undefined);
const {valid}=libs["./url"];
assert(valid("https://cdn.discordapp.com/attachments/1/2/file.webm?ex=3"));
assert(!valid("https://cdn.discordapp.com@example.org/attachments/1/2/test.webm"));
assert(!valid("https://cdn.discordapp.com/attachments/1/2/exe.m3u"));
const {crop}=load("PinterestTool");
assert.deepEqual([...crop(1200,600,1,1,0.5,0.5)],[300,0,600,600]);
assert.deepEqual([...crop(1200,600,2.5,2,1,1)],[600,360,600,240]);
const search=load("PinterestSearch","native.ts",{fetch:async(url,opts)=>{
    assert.equal(url.host,"www.pinterest.com");
    assert.equal(opts.redirect,"error");
    const results=["https://i.pinimg.com/test.gif","https://i.pinimg.com.evil.example/test.gif","https://i.pinimg.com/no.jpg"]
        .map(url=>({images:{orig:{url}}}));
    return {ok:true,json:async()=>({resource_response:{data:{results}}})};
}});
await assert.rejects(search.search(bad,"sun",true),/main frame/);
assert.deepEqual([...await search.search(event,"sun",true)],["https://i.pinimg.com/test.gif"]);
const gpu=load("GpuBinder","native.ts");
assert.throws(()=>gpu.setPreference(event,3));
assert.throws(()=>gpu.setPreference(bad,2));
assert.equal(operations,0);
await gpu.setPreference(event,2);
assert(row.endsWith("GpuPreference=2;"));
await gpu.setPreference(event,0);
assert.equal(row,"");
row=processMock.execPath+"    REG_SZ    GpuPreference=1;";
await assert.rejects(gpu.setPreference(event,2),/Existing/);
const power=load("PowerSync","native.ts");
assert.throws(()=>power.sync(event,"other"));
await Promise.all([power.sync(event,"high"),power.sync(event,"saving"),power.sync(event,"restore")]);
assert.equal(active,base);
await power.sync(event,"high");
active="a1841308-3541-4fab-bc81-f71556f20b4a";
await power.sync(event,"restore");
assert(active.startsWith("a184"));
for (const reason of ["render-process-gone","did-start-navigation","destroyed"]) {
    await power.sync(event,"high");
    sender.emit("did-start-navigation",{isMainFrame:false,isSameDocument:false});
    await new Promise(setImmediate);
    assert(!active.startsWith("a184"));
    sender.emit(reason,{isMainFrame:true,isSameDocument:false});
    await new Promise(setImmediate);
    assert(active.startsWith("a184"));
    assert.equal(sender.listenerCount("render-process-gone"),0);
}
const task=load("TaskbarStatus","native.ts");
const initial=win.setThumbarButtons;
const pending=task.next(event);
assert.equal(buttons.length,4);
win.setThumbarButtons([{tooltip:"host"}]);
assert.equal(buttons.length,5);
buttons[3].click();
assert.equal(await pending,"dnd");
const second=task.next(event);
task.clear(event);
assert.equal(await second,null);
assert.equal(buttons.length,1);
assert.equal(win.setThumbarButtons,initial);
assert.equal(sender.listenerCount("destroyed"),0);
let socket;
const values=[];
class WS {
    static OPEN=1;
    constructor(url){assert.equal(url,"ws://127.0.0.1:6888");socket=this;this.readyState=1;}
    send(data){values.push(JSON.parse(data));}
    close(){this.readyState=3;}
}
channel="chat";
const bridge=load("OrbolayBridge","index.tsx",{WebSocket:WS});
bridge.default.start();
bridge.connect();
socket.onopen();
assert(values[1].states[0].mute);
bridge.default.flux.SPEAKING({userId:"self",speakingFlags:1});
assert(values.at(-1).state.speaking);
bridge.default.stop();
assert.equal(values.at(-1).cmd,"CHANNEL_LEFT");
assert.equal(socket.readyState,3);
console.log("11 voice, media and Windows plugin fixtures passed with simulated host and native operations.");
