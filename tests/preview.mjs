import {createRequire} from "node:module";
import {join,resolve} from "node:path";
import {readFileSync,writeFileSync} from "node:fs";

const host=resolve(process.argv[2]),qa=resolve(process.argv[3]);
const esbuild=createRequire(join(host,"package.json"))("esbuild");
await esbuild.build({entryPoints:[join(host,"src/hexcord/interactions.ts")],bundle:true,format:"iife",globalName:"effects",outfile:join(qa,"effects.js")});
const folder=join(host,"src/components/settings/tabs/plugins");
const tab=join(folder,"PrismPanel.tsx");
const raw=readFileSync(tab,"utf8");
const groups=JSON.parse(raw.match(/export const groups:.*?= (\{.*\});/)[1]);
const names=Object.keys(groups).sort();
const data=names.map(name=>{
    const dir=join(host,"src/userplugins",name);
    let code;
    try{code=readFileSync(join(dir,"index.ts"),"utf8");}catch{code=readFileSync(join(dir,"index.tsx"),"utf8");}
    const tags=Array.from((code.match(/tags:\s*\[([^\]]*)\]/)?.[1]??"").matchAll(/"([^"]+)"/g),m=>m[1]);
    const description=code.split("definePlugin({").at(-1).match(/description:\s*("(?:[^"\\]|\\.)*")/);
    if(!description)throw Error("Missing preview description for "+name);
    return [name,JSON.parse(description[1]),tags];
});
writeFileSync(join(qa,"items.json"),JSON.stringify(data));
await esbuild.build({
    entryPoints:[resolve("tests/preview.tsx")],bundle:true,outfile:join(qa,"preview.js"),
    nodePaths:[join(qa,"node_modules")],
    alias:{'@bridge22':join(host,'src/hexcord/bridge22.tsx'),'@bridge21':join(host,'src/hexcord/bridge21.tsx'),'@community':join(host,'src/hexcord/community.tsx'),"@api/DataStore":join(host,"src/api/DataStore/index.ts"),"@api/MessageUpdater":resolve("tests/preview-store.ts"),"@api/MessageAccessories":resolve("tests/preview-store.ts"),"@api/ContextMenu":resolve("tests/preview-store.ts"),"@utils/web":resolve("tests/preview-store.ts"),"@utils/discord":resolve("tests/preview-store.ts"),"@webpack/common":join(qa,"react.cjs"),"@panel":tab,"@data":join(qa,"items.json")},
    define:{IS_REPORTER:"false",HOST_TAGS:JSON.stringify([...readFileSync(join(host,"src/utils/types.ts"),"utf8").split("const PluginTags = [")[1].split("]")[0].matchAll(/"([^"]+)"/g)].map(m=>m[1])),"process.env.NODE_ENV":'"production"'},
    plugins:[{name:"offline-react",setup(build){
        build.onStart(()=>{writeFileSync(join(qa,"react.cjs"),'exports.React=require("react");exports.Menu={MenuItem:()=>null};Object.assign(exports,window.previewHost={MessageStore:{getMessages:()=>({_array:[]})},RelationshipStore:{isBlocked:()=>false,getFriendIDs:()=>[]},VoiceStateStore:{getVoiceStatesForChannel:()=>({})},showToast:t=>window.lastToast=t.text,UserStore:{getCurrentUser:()=>({id:"17"}),addChangeListener(){},removeChangeListener(){}},DraftStore:{getDraft:()=>""},DraftType:{ChannelMessage:0},UploadHandler:{promptToUpload:()=>{} },StreamerModeStore:{enabled:false,addChangeListener(){},removeChangeListener(){}},PresenceStore:{getStatus:()=>"idle",getActivities:()=>[1],getPrimaryActivity:()=>1,emitChange(){}},UserGuildSettingsStore:{getMessageNotifications:()=>0,isMuted:()=>false,emitChange(){}},GuildMemberStore:{getMember:()=>null},SelectedGuildStore:{getGuildId:()=>null,addChangeListener(){},removeChangeListener(){}},GuildRoleStore:{},RTCConnectionStore:{isConnected:()=>true,getLastPing:()=>84},TypingStore:{getTypingUsers:()=>({a:true})},SelectedChannelStore:{getVoiceChannelId:()=>null,getChannelId:()=>"123",addChangeListener(){},removeChangeListener(){}},GuildStore:{getGuilds:()=>({})},ChannelStore:{getChannel:()=>null},MessageActions:{jumpToMessage:({channelId})=>window.jumped=channelId},FluxDispatcher:{subscribe:(type,fn)=>document.addEventListener(type,fn),unsubscribe:(type,fn)=>document.removeEventListener(type,fn)}});');});
    }}]
});
writeFileSync(join(qa,"index.html"),`<!doctype html><html lang="en"><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1"><title>HexCord • UI test</title><link rel="stylesheet" href="preview.css"><body><div id="root"></div><script src="preview.js"></script></body></html>`);
