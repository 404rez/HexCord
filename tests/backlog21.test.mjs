// SPDX-License-Identifier: GPL-3.0-or-later
import assert from "node:assert/strict";
import { createRequire } from "node:module";
import { readFileSync } from "node:fs";
import { join, resolve } from "node:path";
import { runInNewContext } from "node:vm";

const host=resolve(process.argv[2]);
const {transformSync}=createRequire(join(host,"package.json"))("esbuild");
const read=path=>JSON.parse(readFileSync(path,"utf8"));
const recipes=read(join(host,"src/hexcord/recipes21.json"));
const callbacks=new Map(),timers=new Set(),styles=new Set(),marks=new Set();
const userId="175928847299117063",room="175928847299117065";
const content="you are here? #335577 <:star:175928847299117063> `code` 12:45 https://example.org/a?utm_source=demo https://youtu.be/abc";
const msg={id:"175928847299117064",guild_id:room,channel_id:room,content,timestamp:Date.now(),
    author:{id:userId,username:"Tester",globalName:"Test",getAvatarURL:()=>"https://cdn.discordapp.com/avatars/user/a.png",banner:"abc",primaryGuild:{tag:"TEST"}},
    attachments:["image/gif","audio/ogg","video/mp4"].map((content_type,i)=>({content_type,width:i===0?32:undefined,height:32,size:512,filename:"test.gif",url:"https://cdn.discordapp.com/attachments/123/a.gif"})),
    messageReference:{message_id:"175928847299117067"},reactions:[{emoji:{name:"test"},count:2}],
    stickerItems:[{id:"123"}],embeds:[{rawTitle:"Track",url:"https://example.org/a",rawDescription:"Details"}]
};
let result,video;
const emit=v=>{result=v;};
const element={contains:()=>true,closest:()=>element,querySelector:()=>video,toggleAttribute:key=>marks.has(key)?(marks.delete(key),false):!!marks.add(key),removeAttribute:key=>marks.delete(key)};
const document={createElement:()=>({dataset:{},sheet:{cssRules:[{}]},remove(){styles.delete(this);}}),head:{append(el){styles.add(el);}},getElementById:()=>element};
const imports={
    "./recipes21.json":recipes,
    "@utils/types":{__esModule:true,default:x=>x},
    "@utils/discord":{copyWithToast:async s=>emit(s),insertTextIntoChatInputBox:emit},
    "@utils/web":{saveFile:file=>emit(file.size)},
    "./messageTools":{previewText:(_,c,i,o,s)=>emit(s),registerMessageTool:(n,fn)=>{callbacks.set(n,fn);return ()=>callbacks.delete(n);}},
    "@webpack/common":{Menu:{},showToast:({text})=>emit(text),
        GuildStore:{getGuild:()=>({id:room,name:"Server",icon:"pic",ownerId:userId}),getGuilds:()=>({guild:{name:"Test"}})},
        ChannelStore:{getChannel:()=>({name:"demo",topic:"Topic",guild_id:room})},
        GuildMemberStore:{getMember:()=>({nick:"Test",roles:["123"],joinedAt:Date.now(),colorString:"#fff"})},
        SelectedChannelStore:{getChannelId:()=>room,getVoiceChannelId:()=>room},
        UserStore:{getUser:()=>msg.author},VoiceStateStore:{getVoiceStatesForChannel:()=>[{userId}]},
        PresenceStore:{getStatus:()=>"online",getActivities:()=>[{name:"Test"}]},
        RelationshipStore:{isFriend:()=>true,getFriendIDs:()=>[userId]},
        RTCConnectionStore:{isConnected:()=>true,getLastPing:()=>12}}
};
const window={getSelection:()=>({anchorNode:element,focusNode:element,isCollapsed:false,toString:()=>msg.content}),
    open:url=>{assert.match(url,/^https:\/\//);emit(url);},setTimeout:fn=>{timers.add(fn);return fn;}};
function load(path){
    const module={exports:{}};
    const source=readFileSync(join(host,"src",path+".tsx"),"utf8");
    runInNewContext(transformSync(source,{format:"cjs",loader:"tsx",jsxFactory:"ui"}).code,{
        module,require:key=>{assert(Object.hasOwn(imports,key),key);return imports[key];},window,document,File,URL,TextEncoder,TextDecoder,btoa,atob,
        clearTimeout:key=>timers.delete(key),SpeechSynthesisUtterance:class{},speechSynthesis:{getVoices:()=>[{localService:true}],speak:()=>emit("spoken")},
        ui:(_,props)=>props
    });
    return module.exports;
}
function menu(name){
    const render=callbacks.get(name),items=[];
    assert(render,name);
    render(items,{message:{...msg,blocked:true}});
    assert.equal(items.length,0);
    render(items,{message:msg});
    assert(items.length,name);
    return items;
}
function clean(){
    assert.equal(callbacks.size+marks.size+timers.size+styles.size,0);
}
const api=imports["./bridge21"]=load("hexcord/bridge21");
const samples={json:'{"name":"test"}',age:userId,un64:"YWJj",maths:"12 + 3"};
assert.equal(api.format21("maths","12 + 3",msg),"15");
assert.equal(api.format21("clean","https://example.com/a?utm_medium=ads&ref=1",msg),"https://example.com/a?ref=1");
assert.equal(api.format21("un64","YWJj",msg),"abc");
assert.equal(api.format21("rgb","#ff0080",msg),"rgb(255, 0, 128)");
assert.throws(()=>api.activate21("missing","text"));
for(const [name,r] of Object.entries(recipes)){
    result=undefined;
    video={paused:true,playbackRate:1,play:async()=>emit("play"),requestPictureInPicture:async()=>emit("pip")};
    msg.content=samples[r.value]??content;
    const release=api.activate21(name,"inert fixture");
    if(r.op==="css")assert(styles.size);
    else{
        const first=menu(name)[0];
        first.action();
        if(r.op==="mark")assert.equal(marks.size,1,name);
        else if(r.op==="timer")assert.equal(timers.size,1,name);
        else if(r.op==="video")assert(result||video.muted||video.loop||video.playbackRate!==1,name);
        else{
            if(r.op==="collection"){const items=menu(name);assert.equal(items.length,3,name);items[1].action();}
            assert(result&&!/could not use|No compatible|No matching|No HTTPS/.test(String(result)),name+" · "+result);
        }
    }
    release();clean();
}
msg.content=content;
imports["../../hexcord/catalog21"]=load("hexcord/catalog21");
for(const name of Object.keys(read("catalog/backlog21.json"))){
    const plugin=load("userplugins/"+name+"/index").default;
    assert.equal(plugin.name,name);
    plugin.start();result=undefined;
    if(name==="NoNitroUpsell")assert(styles.size);
    else{
        menu(name)[0].action();
        if(name==="ScheduledMessages")assert.equal(timers.size,1);
        else if(name==="FavouriteAnything")menu(name).at(-1).action();
        else if(["FakeDeleteMessage","DoNotLeak"].includes(name))assert(styles.size);
        else if(name==="Exporter"){menu(name)[1].action();assert.equal(typeof result,"number");}
        else assert(result,name);
    }
    plugin.stop();clean();
}
console.log(Object.keys(recipes).length+" community behaviors and 13 catalog lifecycles passed");
