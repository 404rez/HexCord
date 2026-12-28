// SPDX-License-Identifier: GPL-3.0-or-later
import assert from "node:assert/strict";
import { createRequire } from "node:module";
import { join, resolve } from "node:path";
import { readFileSync } from "node:fs";
import { runInNewContext } from "node:vm";

const root=resolve(process.argv[2]);
const {transformSync}=createRequire(join(root,"package.json"))("esbuild");
const manifest=JSON.parse(readFileSync("catalog/media16.json","utf8"));
const plugins=join(root,"src/userplugins");
let owner="me",badge,modal=0;
const listeners=new Set();
const rows=[{name:"Badge",src:"data:image/png;base64,iVBORw0KGgo="},{name:"Bad",src:"https://elsewhere.invalid/a.png"}];
const modules={
    "@api/DataStore":{get:async key=>key==="hc-mybadges:me"?rows:[]},
    "@api/Badges":{BadgePosition:{START:0,END:1},addProfileBadge:b=>badge=b,removeProfileBadge:b=>{assert.equal(b,badge);badge=null;}},
    "@api/Settings":{definePluginSettings:options=>({store:Object.fromEntries(Object.entries(options).map(([k,v])=>[k,v.default]))})},
    "@webpack/common":{
        UserStore:{getCurrentUser:()=>({id:owner}),addChangeListener:f=>listeners.add(f),removeChangeListener:f=>listeners.delete(f)},
        openModal:()=>modal++,closeModal:()=>modal=0
    },
    "@components/Button":{},"@utils/web":{},
    "@utils/types":{__esModule:true,default:p=>p,OptionType:{}}
};
function load(name,file="index.tsx"){
    const source=readFileSync(join(plugins,name,file),"utf8");
    const module={exports:{}};
    runInNewContext(transformSync(source,{format:"cjs",loader:"tsx"}).code,{module,URL,require:k=>{assert(k in modules,k);return modules[k];}});
    const plugin=module.exports.default;
    if(plugin){
        assert.equal(plugin.name,name);assert.equal(plugin.description,manifest[name][1]);assert(!plugin.enabledByDefault&&!plugin.required);
    }
    return module.exports;
}
modules["../HeartGifs/store"]=load("HeartGifs","store.ts");
const {edit,default:fav}=load("FreeFav");
const a={id:"1",nickname:" Hello ",folder:"Work"};
const b={...a,id:"2"};
const initial=edit(edit([],a,"save"),b,"save");
assert.equal(initial[0].nickname,"Hello");
assert.equal(edit(initial,b,"up")[0].id,"2");
assert.equal(edit(initial,a,"remove").length,1);
assert.equal(edit(initial,a,"save").length,2);
assert.throws(()=>edit(Array(500).fill(a),b,"save"));
fav.start();
await fav.toolboxActions["Local channel favorites"]();assert.equal(modal,1);
const pending=fav.toolboxActions["Local channel favorites"]();fav.stop();await pending;assert.equal(modal,0);

const {parseBackup,merge}=load("GifTransfer");
const gif="https://tenor.com/view/example";
const input=parseBackup({version:2,gifs:[{url:gif+"?q=private",folder:" Cats "},gif,"https://bad.invalid/file.gif",null]});
assert.equal(input.skipped,3);assert.equal(input.rows[0].url,gif);assert.equal(input.rows[0].folder,"Cats");
assert.equal(merge(input.rows,input.rows).present,1);
assert.equal(merge(Array(1000).fill({url:"x"}),input.rows).overflow,1);
assert.equal(parseBackup([gif]).rows[0].folder,"Imported");
assert.throws(()=>parseBackup({}));assert.throws(()=>parseBackup(Array(10001)));
const {default:art}=load("MyBadges");
art.start();await new Promise(resolve=>setImmediate(resolve));
assert.equal(listeners.size,1);assert(badge.shouldShow({userId:"me"}));assert(!badge.shouldShow({userId:"other"}));
assert.equal(badge.getBadges().length,1);assert.equal(badge.getBadges()[0].props.style.width,20);
art.settings.store.first=true;assert.equal(badge.position,0);
owner="other";for(const f of listeners)f();
assert(!badge.shouldShow({userId:"me"}));assert.equal(badge.getBadges().length,0);
art.stop();assert(!badge);assert.equal(listeners.size,0);
console.log("FreeFav lifecycle and ordering, GifTransfer review and merge, MyBadges account scope and teardown passed.");
