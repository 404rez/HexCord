// SPDX-License-Identifier: GPL-3.0-or-later
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { createRequire } from "node:module";
import { join,resolve } from "node:path";
import { runInNewContext } from "node:vm";
import { EventEmitter } from "node:events";
import { PassThrough } from "node:stream";
const base=resolve(process.argv[2]);
const require=createRequire(join(base,"package.json"));
const {transformSync}=require("esbuild");
const source=process.argv.includes("--source")?"userplugins":join(base,"src/userplugins");
const prefs=Object.fromEntries(Object.keys(JSON.parse(readFileSync("catalog/chat15.json","utf8"))).map(n=>[n,{enabled:true}]));
let win,confirm=0,command,deleted=false,listener;
const temp=Object.assign(new EventEmitter(),{
    setPermissionRequestHandler(fn){this.permission=fn;},
    setPermissionCheckHandler(fn){this.check=fn;},
    webRequest:{onBeforeRequest(fn){this.filter=fn;}},
    async clearStorageData(){this.cleared=true;}
});
class BrowserWindow extends EventEmitter{
    constructor(options){super();this.options=options;win=this;this.webContents={setWindowOpenHandler:fn=>this.popup=fn};}
    isDestroyed(){return !!this.dead;}
    destroy(){this.dead=true;this.emit("closed");}
    async loadURL(url){this.url=url;}
    show(){this.shown=true;}
    focus(){this.focused=true;}
}
const modules={
    "@api/Settings":{definePluginSettings:defs=>({store:Object.fromEntries(Object.entries(defs).map(([k,v])=>[k,v.default]))})},
    "@api/Commands":{ApplicationCommandInputType:{},ApplicationCommandOptionType:{}},"@utils/discord":{},"@components/Button":{},"@webpack/common":{},
    "@api/MessageEvents":{addMessagePreSendListener:fn=>listener=fn,removeMessagePreSendListener:fn=>{assert.equal(fn,listener);listener=null;}},
    "@utils/types":{__esModule:true,default:p=>p,OptionType:{}},
    "../../main/settings":{RendererSettings:{store:{plugins:prefs}}},
    electron:{dialog:{showMessageBox:async()=>({response:confirm})},BrowserWindow,session:{fromPartition:(key,opts)=>{
        assert(key.startsWith("hc-qx-"));assert.equal(opts.cache,false);return temp;
    }}},
    "node:crypto":require("node:crypto"),"node:os":{tmpdir:()=>"fake"},
    "node:path":require("node:path"),"node:fs":{existsSync:()=>true},
    "node:fs/promises":{mkdtemp:async()=>"tmp",writeFile:async()=>{},readFile:async()=>Buffer.from("377abcaf271c","hex"),rm:async()=>deleted=true},
    "node:child_process":{spawn:(exe,args,opts)=>{
        const child=Object.assign(new EventEmitter(),{stdin:new PassThrough(),stdout:new PassThrough()});
        command={exe,args,opts};
        child.stdin.on("data",data=>command.data=data.toString());
        setImmediate(()=>{child.stdout.write("output");child.emit("close",0);});
        return child;
    }}
};
function load(plugin,file="index.tsx"){
    const module={exports:{}};
    const path=join(plugin,file);
    const src=readFileSync(join(source,path),"utf8").replaceAll("\r\n","\n");
    assert.equal(src,readFileSync(join("userplugins",path),"utf8").replaceAll("\r\n","\n"));
    const {code}=transformSync(src,{loader:"tsx",format:"cjs"});
    runInNewContext(code,{module,React:{createElement:(component,props,...children)=>({component,...props,children:children.flat()})},Buffer,URL,AbortController,Uint8Array,TextEncoder,TextDecoder,atob,btoa,crypto,process:{platform:"win32"},setTimeout,clearTimeout,
        require:id=>{assert(Object.hasOwn(modules,id),id);return modules[id];}});
    return module.exports;
}
modules["../EncryptedMessage"]=load("EncryptedMessage");
const hidden=load("InvisibleChat");
const pass="test-passphrase";
const msg=await hidden.hide("Example text","Sample ☀",pass);
assert.equal(msg.replace(/[\u200B\u200C\u2060\u2062\u2063]/g,""),"Example text");
assert.equal(await hidden.reveal(msg,pass),"Sample ☀");
await assert.rejects(hidden.reveal(msg,pass+"wrong"));
await assert.rejects(hidden.hide("Cover","x".repeat(401),pass));
const frame={url:"https://canary.discord.com/channels/@me"};
const sender=Object.assign(new EventEmitter(),{mainFrame:frame,id:5,isDestroyed:()=>false});
const event={sender,senderFrame:frame};
const wrong={sender,senderFrame:{...frame}};
const qx=load("QxChat","native.ts");
await assert.rejects(qx.open(wrong));
await qx.open(event);assert.equal(win.url,"https://qxch.at/app/");assert.equal(temp.check(),false);
assert(win.shown&&win.options.webPreferences.sandbox&&!win.options.webPreferences.nodeIntegration);
temp.webRequest.filter({resourceType:"mainFrame",url:"https://example.org/"},r=>assert(r.cancel));
qx.close(event);assert(win.dead&&temp.cleared);
const pgp=load("IGP","native.ts");
await assert.rejects(pgp.convert(event,"message","--option"));
await assert.rejects(pgp.convert(event,"message","a".repeat(40)),/Cancelled/);
assert.equal(command,undefined);
confirm=1;
assert.equal(await pgp.convert(event,"message","a".repeat(40)),"output");
assert.equal(command.data,"message");assert(!command.args.includes("message"));
const zip=load("SecureZipper","native.ts");
await assert.rejects(zip.pack(event,"../foo",new Uint8Array([5]),pass));
await zip.pack(event,"file.txt",new Uint8Array([5]),pass);
assert(deleted&&!command.args.join(" ").includes(pass)&&command.data.startsWith(pass));
assert.equal(sender.listenerCount("destroyed"),0);
const vapor=load("vaporwaveText","index.ts").default;
vapor.start();
const automaticDraft={content:"test"};
listener("1",automaticDraft);assert.equal(automaticDraft.content,"test");
vapor.settings.store.automatic=true;vapor.settings.store.channels="2";
listener("1",automaticDraft);assert.equal(automaticDraft.content,"test");
listener("2",automaticDraft);assert.equal(automaticDraft.content,"ｔｅｓｔ");
automaticDraft.content="https://example.org/";listener("2",automaticDraft);assert.equal(automaticDraft.content,"https://example.org/");
vapor.stop();assert(!listener);
const scheduler=load("MessageScheduler");
assert.equal(scheduler.delay("2099-02-31 12:00"),0);assert(scheduler.delay("2099-03-01 12:00")>0);
let channel="here", draft="", prompt="", action;
modules["@utils/discord"].insertTextIntoChatInputBox=value=>draft=value;
modules["../TestCordAI/local"]={modelOption:{default:"local"},localModel:()=>({preview:(_label,_model,instruction)=>prompt=instruction})};
modules["../../hexcord/composer"]={composer:(_name,correct)=>({correct})};
Object.assign(modules["@webpack/common"],{
    UserStore:{getCurrentUser:()=>({id:"self"})},
    ChannelStore:{getChannel:()=>({id:channel,isDM:()=>true,isPrivate:()=>true})},
    SelectedChannelStore:{getChannelId:()=>channel},DraftStore:{getDraft:()=>"Hello"},DraftType:{},
    FluxDispatcher:{dispatch:e=>action=e},Menu:{MenuItem:"menu"}
});
const grammar=load("GrammarFix").default;
grammar.settings.store.exceptions="hes";
assert.equal(grammar.correct("hes here. theyd agree"),"hes here. They'd agree");
const responder=load("AutoResponder").default;
responder.settings.store.presets="First | Second";
responder.settings.store.recipients="alice";
const items=[];
const message={content:"Hello",channel_id:"here",author:{id:"bob"}};
responder.contextMenus.message(items,{message});
assert.equal(items.length,0);
message.author.id="alice";
responder.contextMenus.message(items,{message});
items[1].children[1].action();assert.equal(draft,"Second");
channel="other";items[1].children[0].action();assert.equal(draft,"Second");
channel="here";
const personify=load("Personify").default;
Object.assign(personify.settings.store,{tilde:false,playful:true,intensity:9});
const menu=[];
personify.contextMenus["textarea-context"](menu);
menu[0].action();assert.match(prompt,/Dramatically/);assert.match(prompt,/No trailing tildes/);
const repeat=load("RepeatMessage").default;
const repeatMenu=[];
repeat.contextMenus.message(repeatMenu,{message});
repeatMenu[1].action();assert.equal(action.shouldMention,false);assert.equal(draft,message.content);
console.log("Chat 1.5 Web Crypto, tool input safety, isolated session and composer fixtures passed.");
