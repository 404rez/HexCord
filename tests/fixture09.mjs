// SPDX-License-Identifier: GPL-3.0-or-later
import assert from "node:assert/strict";
import { readFileSync, readdirSync } from "node:fs";
import { createRequire } from "node:module";
import { join, resolve } from "node:path";
import { runInNewContext } from "node:vm";

const base = resolve(process.argv[2]);
const { transformSync } = createRequire(join(base, "package.json"))("esbuild");
const read = file => readFileSync(file, "utf8").replaceAll("\r\n","\n");
const common = {
    closeModal(){},
    Menu: { MenuItem: "menu", MenuCheckboxItem:"checkbox" },
    React: { useSyncExternalStore: (_,get) => get() }
};
export const host = common;
export const db = new Map(), notifications = [], actions = [], toasts = [];
export const session = { id:"me", muted:false, blocked:false, current:"other", status:"online" };
Object.assign(common,{
    UserStore:{getCurrentUser:()=>({id:session.id}),getUser:id=>({id,username:id})},
    PresenceStore:{getStatus:id=>id===session.id?session.status:"offline"},
    RelationshipStore:{
        isFriend:id=>id==="alex", getFriendIDs:()=>["alex","zoe"], getNickname:()=>null,
        getRelationshipType:id=>id==="alex"?1:0, isBlockedOrIgnored:()=>session.blocked,
        getSince:()=>new Date(Date.now()-370*86400000).toISOString()
    },
    NavigationRouter:{transitionTo:path=>actions.push(path),transitionToGuild:id=>actions.push(id)},
    ChannelStore:{getChannel:id=>({id,type:0,guild_id:"g",name:"chat"})},
    GuildStore:{getGuild:id=>({id,name:"Home",ownerId:"boss"})},
    SelectedChannelStore:{getChannelId:()=>session.current},
    UserGuildSettingsStore:{isGuildOrCategoryOrChannelMuted:()=>session.muted},
    showToast:toast=>toasts.push(toast.text)
});

export const logs=[], timers=new Set();
const imports = {
    "@api/Commands":{ApplicationCommandInputType:{BUILT_IN:1},ApplicationCommandOptionType:{USER:6},
        findOption:(opts,key)=>opts[key],sendBotMessage:(_,msg)=>actions.push(msg.content)},
    "@utils/types":{__esModule:true,default:p=>p,OptionType:{}},
    "@api/Settings":{definePluginSettings:defs=>({defs,store:Object.fromEntries(Object.entries(defs).map(([k,v])=>[k,v.default??v.options?.find(o=>o.default)?.value]))})},
    "@api/Notifications":{showNotification:async data=>notifications.push(data)},
    "@api/DataStore":{get:async k=>db.get(k),update:async(k,fn)=>{db.set(k,fn(db.get(k)));}},
    "@components/Button":{Button:"button"},
    "@utils/discord":{openImageModal:data=>actions.push(data.url)},
    "@utils/web":{},
    "@webpack/common":common
};
function load(staged, original) {
    const source=read(join(base,"src",staged));
    assert.equal(source,read(original));
    const module={exports:{}};
    const create=(type,props,...children)=>typeof type==="function"?type(props):{type,...props,children};
    const code=transformSync(source,{loader:"tsx",jsxFactory:"create",format:"cjs"}).code;
    runInNewContext(code,{module,create,console:{info:(_,v)=>logs.push(v)},
        setTimeout:fn=>{timers.add(fn);return fn;},clearTimeout:fn=>timers.delete(fn),require:id=>{assert(Object.hasOwn(imports,id),id);return imports[id];}});
    return module.exports;
}
imports["../../hexcord/alerts09"]=load("hexcord/alerts09.ts","overlay/logic/alerts09.ts");
imports["../../hexcord/filter09"]=load("hexcord/filter09.ts","overlay/logic/filter09.ts");
export function family(name) {
    return Object.fromEntries(Object.keys(JSON.parse(read("catalog/"+name+".json"))).map(n=>{
        const dir=join("userplugins",n);
        const file=join(dir,readdirSync(dir).find(f=>/^index\.tsx?$/.test(f)));
        const api=load(file,file);
        assert.equal(api.default.name,n);
        assert(!api.default.enabledByDefault && !api.default.required && (!api.default.commands || n==="BetterCommands"));
        return [n,api];
    }));
}
