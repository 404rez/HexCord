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
const listeners=new Set(),styles=new Set(),timers=new Set();
let guild="one",global=false,pruned=0,response=0,child;
const store={
    addChangeListener:fn=>listeners.add(fn),removeChangeListener:fn=>listeners.delete(fn),
    getGuildId:()=>guild,getCurrentUser:()=>({id:"self"}),getGuild:()=>({})
};
const plugins={Example:{managedStyle:"example",name:"Example"},Invalid:{start(){},managedStyle:"bad",name:"Invalid"}};
const modules={
    "@utils/types":{__esModule:true,default:p=>p,OptionType:{}},
    "@api/Settings":{
        definePluginSettings:defs=>({store:Object.fromEntries(Object.entries(defs).map(([k,v])=>[k,v.default]))}),
        SettingsStore:{addGlobalChangeListener:store.addChangeListener,removeGlobalChangeListener:store.removeChangeListener}
    },
    "@webpack/common":{UserStore:store,SelectedGuildStore:store,GuildStore:store},
    "@api/PluginManager":{isPluginEnabled:()=>global},
    "@components/Button":{},
    "@api/Styles":{enableStyle:x=>styles.add(x),disableStyle:x=>styles.delete(x)},
    "~plugins":plugins,
    "../../main/settings":{RendererSettings:{store:{plugins:{FloeP2PService:{enabled:true}}}}},
    "node:path":require("node:path"),
    "node:fs/promises":{lstat:async()=>({isFile:()=>true})},
    "electron":{BrowserWindow:{fromWebContents:()=>({})},dialog:{
        showOpenDialog:async()=>({filePaths:[resolve("example.txt")]}),showMessageBox:async()=>({response})
    }},
    "node:child_process":{spawn:(file,args,opts)=>{
        assert.equal(args[0],"send");assert.equal(args[1],resolve("example.txt"));assert(!opts.shell);
        return child=Object.assign(new EventEmitter(),{stdout:new EventEmitter(),exitCode:null,kill(){this.killed=true;}});
    }}
};
const read=file=>readFileSync(join(root,"src",file),"utf8");
function load(source,context={}){
    const module={exports:{}};
    const arm=fn=>{timers.add(fn);return fn;};
    runInNewContext(transformSync(source,{format:"cjs",loader:"tsx"}).code,{
        module,require:k=>{assert(k in modules,k);return modules[k];},URL,console,process:{platform:"win32"},
        setTimeout:arm,clearTimeout:fn=>timers.delete(fn),setInterval:arm,clearInterval:fn=>timers.delete(fn),...context
    });
    return module.exports;
}
const plugin=n=>load(read("userplugins/"+n+"/index.tsx"));
function tick(){for(const fn of [...timers]){timers.delete(fn);fn();}}
modules["../ArgonCoreAPI"]=plugin("ArgonCoreAPI");
const framework=plugin("GuildPluginsFramework").default;
framework.settings.store.rules={"self:one":["Example","Invalid"]};
framework.start();tick();
assert.deepEqual([...styles],["example"]);
function move(id){guild=id;for(const fn of listeners)fn();tick();}
move("two");assert.equal(styles.size,0);
move("one");global=true;move("two");assert(styles.has("example"));
global=false;styles.clear();move("one");framework.stop();
assert.equal(styles.size+listeners.size+timers.size,0);
const {runtime}=modules["../../prismdock/orchestration"]=load(read("prismdock/orchestration.ts"));
const orch=plugin("OrchestratorAPI").default;
orch.start();
const callback=()=>{};
for(let i=0;i<3;i++)runtime.failed(callback,"menu","failure");
assert(runtime.blocked(callback,"menu"));assert(!runtime.blocked(callback,"other"));
runtime.forget(callback);assert.equal(runtime.paused(),0);
const host=read("api/PluginManager.ts");
const flux=load(host.slice(host.indexOf("const hcOriginalFlux"),host.indexOf("export function subscribeAllPluginsFluxEvents")),{
    hcRuntime:runtime,logger:{debug(){},error(){assert.fail();}},IS_REPORTER:false,subscribedFluxEventsPlugins:new Set()
});
let called=0,listener;
const original=()=>called++;
const subscriber={name:"StaffDetector",started:true,flux:{VOICE_STATE_UPDATES:original}};
const dispatcher={subscribe:(key,fn)=>listener=fn,unsubscribe:(key,fn)=>assert.equal(fn,listener)};
for(let i=1;i<=5;i++){
    flux.subscribePluginFluxEvents(subscriber,dispatcher);
    listener();listener();tick();assert.equal(called,i);
    listener();flux.unsubscribePluginFluxEvents(subscriber,dispatcher);tick();
    assert.equal(called,i);assert.equal(subscriber.flux.VOICE_STATE_UPDATES,original);
}
assert.equal(runtime.skipped,5);orch.stop();assert.equal(runtime.options,undefined);
plugins.AppleEmojis={pruneCache:cutoff=>{assert(cutoff<Date.now());return ++pruned;}};
plugins.MessageTranslate={pruneCache:()=>assert.fail()};
const resource=plugin("ResourceManager").default;
resource.start();for(const timer of timers)timer();resource.stop();
assert.equal(pruned,1);assert.equal(timers.size,0);
const night=plugin("NightcordHelper");
assert.equal(night.escapeLists("- bullet\n\x60\x60\x60\n+ code"),"\\- bullet\n\x60\x60\x60\n+ code");
const floe=load(read("userplugins/FloeP2PService/native.ts"));
const frame={url:"https://canary.discord.com"},sender=Object.assign(new EventEmitter(),{mainFrame:frame,id:1,isDestroyed:()=>false});
const event={sender,senderFrame:frame};
await assert.rejects(floe.send({...event,senderFrame:{...frame}},false));
assert.equal(await floe.send(event,false),"Cancelled");assert(!child);
response=1;await floe.send(event,false);
child.stdout.emit("data","Code example-123\n");assert.match(floe.status(event),/example-123/);
sender.emit("did-start-navigation",{isMainFrame:true,isSameDocument:false});
assert(child.killed);assert.equal(sender.eventNames().length+timers.size,0);
console.log("1.5 scoped styles, repeated Flux toggles, menu guards, pruning, message lists and mocked Floe passed");
