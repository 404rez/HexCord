// SPDX-License-Identifier: GPL-3.0-or-later
import assert from "node:assert/strict";
import { spawnSync } from "node:child_process";
import { readFileSync } from "node:fs";
import { createRequire } from "node:module";
import { join,resolve } from "node:path";
const base=resolve(process.argv[2]);
const require=createRequire(join(base,"package.json"));
const { buildSync,transformSync }=require("esbuild");
const manifest=JSON.parse(readFileSync("catalog/core12.json","utf8"));
const read=f=>readFileSync(f,"utf8").replaceAll("\r\n","\n");
const sources=[];
function include(id,file,project=file) {
    const source=read(join(base,"src",file));
    assert.equal(source,read(project));
    const {code}=transformSync(source,{loader:"tsx",format:"cjs",jsxFactory:"create",jsxFragment:"fragment"});
    sources.push("mods["+JSON.stringify(id)+"]=(()=>{const module={exports:{}};"+code+"\nreturn module.exports;})();");
}
for(const helper of ["files11.tsx","links12.ts","gif12.ts"])
    include("../../hexcord/"+helper.split(".")[0],"hexcord/"+helper,"overlay/logic/"+helper);
for(const name of Object.keys(manifest)) include(name,"userplugins/"+name+"/index.tsx");
const libs=buildSync({stdin:{contents:'export * as fflate from "fflate";export * as gifenc from "gifenc";',resolveDir:base},
    globalName:"libraries",bundle:true,format:"iife",write:false}).outputFiles[0].text;

async function tests(mods,names) {
    const check=(v,why)=>{ if(!v) throw Error(why); };
    const env=window.GLOBAL_ENV={RELEASE_CHANNEL:"canary"};
    const badges=new Set(), calls=[], listeners=new Set(), timers=new Set();
    const rtc=window.RTCPeerConnection;
    const devices=navigator.mediaDevices.enumerateDevices;
    const permissions=Notification.requestPermission;
    for(const obj of [document,window]) {
        const add=obj.addEventListener.bind(obj), remove=obj.removeEventListener.bind(obj);
        obj.addEventListener=(name,fn,...args)=>{listeners.add(fn);add(name,fn,...args);};
        obj.removeEventListener=(name,fn,...args)=>{listeners.delete(fn);remove(name,fn,...args);};
    }
    const turn=()=>new Promise(resolve=>native(resolve,0));
    const native=window.setTimeout.bind(window);
    window.setInterval=window.setTimeout=fn=>{timers.add(fn);return fn;};
    window.clearInterval=window.clearTimeout=id=>timers.delete(id);
    let status={text:"original"};
    const settings={};
    const command={name:"sample",execute:x=>x+1};
    const original=command.execute;
    const plugins={Demo:{commands:[command]}};
    const host={
        FluxDispatcher:{wait:fn=>fn(),dispatch:e=>calls.push(e)},
        UserStore:{getCurrentUser:()=>({id:"1"})},
        showToast:e=>calls.push(e),closeModal(){},Menu:{},React:{}
    };
    const create=(type,props,...children)=>({type,props,children}),fragment="fragment";
    Object.assign(mods,{
        "@api/SettingsSync/offline":{},
        "@api/Settings":{Settings:{plugins:{}},definePluginSettings:def=>({def,store:Object.fromEntries(Object.entries(def).map(([k,v])=>[k,v.default]))})},
        "@api/UserSettings":{getUserSetting:()=>({getSetting:()=>status,updateSetting:async s=>{status=s;}})},
        "@api/Badges":{addProfileBadge:b=>badges.add(b),removeProfileBadge:b=>badges.delete(b)},
        "@api/DataStore":{get:async k=>settings[k],set:async(k,v)=>{settings[k]=v;}},
        "@api/PluginManager":{isPluginEnabled:()=>true,plugins},
        "@utils/types":{__esModule:true,default:p=>p,OptionType:{}},
        "@utils/Logger":{Logger:class {}},
        "@webpack/common":host,"@webpack":{findByPropsLazy:()=>({})},
        "~plugins":{__esModule:true,default:plugins},
        "@components/Button":{},"@components/settings":{},"@components/Paragraph":{},
        "@utils/web":{},"@utils/discord":{},"@plugins/spotifyControls/SpotifyStore":{}
    });
    function require(id){check(Object.hasOwn(mods,id),id);return mods[id];}
    // LOAD_MODULES
    const list=names.map(n=>mods[n].default);
    for(const p of list) {
        if(p.name==="StatusCycler") p.settings.store.phrases="alpha|beta";
        await p.start?.();
    }
    await turn();
    const sample=await mods.VoiceMessageTranscriber.wav(new Float32Array([-1,0,1])).arrayBuffer();
    check(sample.byteLength===50 && new DataView(sample).getUint32(24,true)===16000,"16 kHz WAV encoding");
    const now=[{UserName:"other",NowPlayingItem:{Name:"Private"}},{UserName:"demo",NowPlayingItem:{Name:"Example",Type:"Audio"}}];
    check(mods.MediaStatus.activity(now,"demo").details==="Example" && !mods.MediaStatus.activity(now,"missing"),"Jellyfin user isolation");
    const shared=JSON.stringify({format:"hexcord-list-1",plugins:["Demo","Demo","absent","__proto__"]});
    check(mods.ShareSetup.parse(shared).join()==="Demo","plugin list filter");
    const prefs=mods.SetupImport.changes(JSON.stringify({plugins:{Demo:{enabled:true,isFavorite:true,secret:"ignored"}}}));
    check(prefs.length===1 && prefs[0].key==="isFavorite","selective import");
    check(status.text==="alpha","custom status");
    check(env.RELEASE_CHANNEL==="staging","channel label");
    check(badges.size===1,"badge registration");
    check(command.execute!==original && command.execute(2)===3,"callback profiling");
    check(window.RTCPeerConnection!==rtc && navigator.mediaDevices.enumerateDevices!==devices,"media restrictions");
    check(document.documentElement.dataset.hcOrigins==="two","origins");
    check(document.documentElement.dataset.hcShortcuts,"shortcut controls");
    check(mods.DiscordHardened.risky("invoice.pdf.exe")&&!mods.DiscordHardened.risky("invoice.pdf"),"attachment flags");
    const id="a".repeat(22), track=mods.SpotifyAddToQueue.track;
    check(track("https://open.spotify.com/track/"+id)===id&&!track("https://evil.test/track/"+id),"track parsing");
    const {links}=mods["../../hexcord/links12"];
    check(links("https://example.org/ https://example.org/ https://x:y@example.org/ http://example.org https://localhost/").length===1,"preview allowlist");
    const css=mods.QuickSnippet.snippet;
    check(css("\x60\x60\x60css\np{color:red}\x60\x60\x60")==="p{color:red}"&&!css("\x60\x60\x60css\np{background:url(x)}\x60\x60\x60"),"CSS check");
    const secret="synthetic test phrase";
    const text=await mods.SecureCord.seal(secret,"Hello 👋");
    check(await mods.SecureCord.read(secret,text)==="Hello 👋","roundtrip");
    const file=mods.WebpackTarball.archive({"17":()=>42,"../unsafe":()=>false});
    check(file.size===2048 && (await file.text()).startsWith("modules/17.js"),"archive");
    const zip=mods.fflate.zipSync({"word/document.xml":new TextEncoder().encode("<doc><p>Paragraph</p></doc>")});
    check(mods.FileViewer.extract(zip)==="Paragraph","Office preview");
    const canvas=document.createElement("canvas");
    canvas.width=64;canvas.height=48;
    const gif=mods["../../hexcord/gif12"].encoder(64,48,"ok");
    gif.frame(canvas,100);
    const image=gif.finish();
    check((await image.text()).startsWith("GIF89a"),"GIF output");
    const decoded=await createImageBitmap(image);
    check(decoded.width===64 && decoded.height===90,"GIF caption dimensions");decoded.close();
    check((await mods.VAnalyzer.digest(new Uint8Array())).length===64,"file fingerprint");
    for(const p of list.reverse()) await p.stop?.();
    await turn();
    check(status.text==="original" && env.RELEASE_CHANNEL==="canary","state restoration");
    check(!listeners.size && !timers.size && !badges.size,"listener, timer and badge cleanup");
    check(command.execute===original,"profiling restoration");
    check(window.RTCPeerConnection===rtc && navigator.mediaDevices.enumerateDevices===devices && Notification.requestPermission===permissions,"media restoration");
    check(!document.head.querySelector("style") && !document.documentElement.dataset.hcOrigins && !document.documentElement.dataset.hcShortcuts,"DOM cleanup");
}
const program="async()=>{"+libs+"\nawait ("+String(tests).replace("// LOAD_MODULES",()=>sources.join("\n"))+")(libraries,"+JSON.stringify(Object.keys(manifest))+");}";
const result=spawnSync("python",["-X","utf8","-c",`
import sys
from pathlib import Path
from tempfile import TemporaryDirectory
from playwright.sync_api import sync_playwright
with TemporaryDirectory() as work, sync_playwright() as pw:
    fixture=Path(work)/'fixture.html'
    fixture.write_text('<!doctype html><body></body>')
    browser=pw.chromium.launch(channel="chromium",headless=True)
    page=browser.new_page(offline=True)
    page.goto(fixture.as_uri())
    page.evaluate(sys.stdin.read())
    browser.close()
`],{input:program,encoding:"utf8",timeout:30000});
if(result.error) throw result.error;
assert.equal(result.status,0,result.stderr);
console.log(Object.keys(manifest).length+" core plugin registrations, lifecycle, local media, file and privacy checks passed.");
