// SPDX-License-Identifier: GPL-3.0-or-later
import assert from "node:assert/strict";
import {createRequire} from "node:module";
import {readFileSync} from "node:fs";
import {join,resolve} from "node:path";
import {runInNewContext} from "node:vm";
const host=resolve(process.argv[2]);
const {transformSync}=createRequire(join(host,"package.json"))("esbuild");
const read=name=>JSON.parse(readFileSync(name,"utf8"));
const base=join(host,"src/hexcord");
const recipes=read(join(base,"recipes22.json"));
const packs=read(join(base,"packages.json"));
const id="175928847299117063";
const a={id,username:"Amy",bot:true,globalName:"Friend",publicFlags:128,getAvatarURL:()=>"https://example.com/amy.jpg"};
const channel={id,name:"Room",type:2,guild_id:id};
const guild={id,name:"Example",icon:"icon",banner:"banner"};
const now=Date.now();
const m={author:a,channel_id:id,guild_id:id,id,timestamp:now,editedTimestamp:now,pinned:true,webhookId:id,thread:{id},
    messageReference:{message_id:id},stickerItems:[{name:"Red",id}],reactions:[{count:5,emoji:{name:"🔥"}}],
    poll:{question:{text:"Where?"},answers:[{pollMedia:{text:"Here"}}]},
    attachments:["image","video","audio"].map(type=>({url:"https://example.com/"+type+".gif",filename:type+".gif",width:32,height:16,waveform:"abc",content_type:type+"/test",size:23})),
    embeds:[{url:"https://example.com",image:{url:"https://example.com/test.png"}}],
    content:"> Quote\n!run\n- task\n<@17> #tag <:cake:123> <t:1670000000> **Hello** ||spoiler|| \x60\x60\x60code\x60\x60\x60 "+
        "github.com x.com tiktok.com youtu.be spotify.com tenor.com steamcommunity.com twitch.tv discord.gg".split(" ").map(s=>"https://"+s+"/a").join(" ")+" extra".repeat(90)};
const callbacks=new Map();
let result;
const common={
    Menu:{},SelectedChannelStore:{getChannelId:()=>id,getVoiceChannelId:()=>id},
    ChannelStore:{getChannel:()=>channel,getMutableGuildChannelsForGuild:()=>({a:channel,b:{...channel,id:"456",type:4},hidden:{name:"FORBIDDEN",type:2}})},
    MessageStore:{getMessages:()=>({_array:[m,{...m,id:"1",author:{id:"b"},content:"FORBIDDEN"}]})},
    GuildStore:{getGuild:()=>guild,getGuilds:()=>({guild})},
    GuildRoleStore:{getSortedRoles:()=>[{id,name:"Moderator"}]},
    GuildMemberStore:{getMembers:()=>[{userId:id,roles:[id],nick:"Bird",premiumSince:now,joinedAt:now}],getMember:()=>({})},
    VoiceStateStore:{getVoiceStatesForChannel:()=>({amy:{userId:id,selfVideo:true,selfStream:true}})},
    PresenceStore:{getStatus:()=>"idle",getActivities:()=>[{name:"Game",type:0,details:"Online"}]},
    PermissionStore:{can:(_,c)=>!!c.id},PermissionsBits:{VIEW_CHANNEL:1},
    RelationshipStore:{getFriendIDs:()=>[id],isBlocked:x=>x==="b"},
    UserStore:{getUser:()=>a,getCurrentUser:()=>({id:"17"})},EmojiStore:{getGuildEmoji:()=>[{id,name:"cake"}]},
    DraftStore:{getDraft:()=>"draft"},DraftType:{ChannelMessage:0},showToast:v=>result=v.text
};
const imports={"@webpack/common":common,"./packages.json":packs,"./recipes22.json":recipes,
    "@utils/discord":{insertTextIntoChatInputBox:v=>result=v},"@utils/web":{saveFile:f=>result=f.name},
    "@utils/types":{__esModule:true,default:x=>x},
    "./messageTools":{previewText:(...args)=>result=args.at(-1),registerMessageTool:(n,cb)=>{callbacks.set(n,cb);return ()=>callbacks.delete(n);}}};
const win={getSelection:()=>({toString:()=>"#5865f2"}),open:u=>result=u};
const doc={createElement:()=>({style:{},append(){},close(){},showModal(){result="opened";}}),body:{append(){}}};
function load(path){
    const module={exports:{}};
    const code=transformSync(readFileSync(path,"utf8"),{loader:"tsx",format:"cjs",jsxFactory:"ui"}).code;
    runInNewContext(code,{module,require:k=>{assert(k in imports,k);return imports[k];},URL,File,document:doc,window:win,ui:(_,p)=>p});
    return module.exports;
}
const {collect}=imports["./data22"]=load(join(base,"data22.ts"));
const {processRows,activate22}=load(join(base,"bridge22.tsx"));
for(const [name,r] of Object.entries(recipes)){
    const saved=channel.guild_id;
    if(r.value==="dm")channel.guild_id=null;
    const rows=collect(r.value,m);
    channel.guild_id=saved;
    assert(rows.length,name);
    assert(!JSON.stringify(rows).includes("FORBIDDEN"),name);
    assert(processRows(r.op,rows,"",[]).length,name);
    const release=activate22(name,"verified");
    const items=[];
    callbacks.get(name)(items,{message:m});
    assert.equal(items.length,1);
    release();
    assert.equal(callbacks.size,0);
}
const testRows=[{value:"Hello there",group:"One"},{value:"Goodbye",group:"One"}];
assert.equal(processRows("search",testRows,'"hello there" one',[]).length,1);
assert.equal(processRows("filter",testRows,"good",[]).length,1);
assert.match(processRows("last",testRows,"",[])[0],/Goodbye/);
assert.equal(processRows("diff",testRows,"",["One · Hello there"]).length,1);
assert.equal(processRows("highlight",testRows,"[",[]).length,0);
imports["../../hexcord/catalog22"]=load(join(base,"catalog22.tsx"));
for(const name of Object.keys(read("catalog/backlog22.json"))){
    const p=load(join(host,"src/userplugins",name,"index.tsx")).default;
    p.start();
    const items=[];
    callbacks.get(name)(items,{message:m});
    result=null;
    items[0].action();
    if(name!=="ChromeTabs")assert(result,name);
    else{callbacks.get(name)(items,{message:m});assert.equal(items.length,3);}
    p.stop();
    assert.equal(callbacks.size,0);
}
console.log("2.2 data collectors, filters, menu lifecycle, and catalog actions passed");
