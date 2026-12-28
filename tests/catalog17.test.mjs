// SPDX-License-Identifier: GPL-3.0-or-later
import assert from "node:assert/strict";
import { createRequire } from "node:module";
import { join, resolve } from "node:path";
import { readFileSync } from "node:fs";
import { runInNewContext } from "node:vm";

const root = resolve(process.argv[2]);
const require = createRequire(join(root, "package.json"));
const { transformSync } = require("esbuild");
const hash = "a".repeat(32);
let user = { id:"123", email:"never export this", avatar:hash, avatarDecorationData:{asset:"decoration"},nameplate:{asset:"plate"} };
let profile = { userId:"123", banner:hash, themeColors:[0,255], profileEffectId:"effect", bio:"exclude" };
let closed, requested = [];
let response = async () => ({ ok:true, blob:async () => new Blob(["image"],{type:"image/webp"}) });
const modules = {
    "@api/Settings": { definePluginSettings:defs=>({store:Object.fromEntries(Object.entries(defs).map(([key,value])=>[key,value.default]))}) },
    "@api/DataStore": {},
    "@utils/types": { __esModule:true, default:p=>p, OptionType:{} },
    "@utils/web": {},
    "@webpack/common": {
        UserStore: { getCurrentUser:()=>user },
        UserProfileStore: { getUserProfile:()=>profile },
        closeModal: id=>closed=id
    },
    "@components/Button": {}
};
function load(name) {
    const module = { exports:{} };
    const src = readFileSync(join(root,"src/userplugins",name,"index.tsx"),"utf8");
    const {code} = transformSync(src,{loader:"tsx",format:"cjs"});
    runInNewContext(code,{
        module,require:id=>{assert(id in modules,id);return modules[id];},
        File,Blob,crypto,AbortController,
        fetch:(url,options)=>{
            requested.push(url);
            assert.equal(options.credentials,"omit");
            assert.equal(options.redirect,"error");
            assert.equal(options.referrerPolicy,"no-referrer");
            return response();
        }
    });
    assert.equal(module.exports.default.name,name);
    assert(!module.exports.default.enabledByDefault && !module.exports.default.required);
    return module.exports;
}

const fs = load("FileSplitter");
const bytes = new Uint8Array(2*1024*1024+17);
bytes[0]=12;bytes[1048576]=73;bytes[bytes.length-1]=91;
const original = new File([bytes],"notes.zip");
const parts = fs.split(original,1);
assert.equal(parts.length,3);
assert.equal(parts[2].size,17);
const restored = fs.joinParts([...parts].reverse());
assert.equal(restored.name,"notes.zip.restored.bin");
assert.deepEqual(new Uint8Array(await restored.arrayBuffer()),bytes);
assert.throws(()=>fs.joinParts(parts.slice(1)),/Missing/);
assert.throws(()=>fs.joinParts([parts[0],parts[0],parts[2]]),/Duplicate/);
assert.throws(()=>fs.joinParts([parts[0],parts[1],new File(["x"],parts[2].name)]),/truncated/);
assert.throws(()=>fs.joinParts([parts[0],parts[1],fs.split(original,1)[2]]),/mixed/);
for (const size of [0,0.25,101,Infinity,NaN]) assert.throws(()=>fs.split(original,size));
assert.throws(()=>fs.split(original,4));
assert.throws(()=>fs.split({size:513*1024*1024},1));
fs.default.start();fs.default.stop();
assert.equal(closed,"hc-file-splitter");
assert.equal(requested.length,0);

const keeper = load("ProfileKeeper");
const capture = () => keeper.capture("123",new AbortController().signal);
await assert.rejects(capture);
keeper.default.start();
const row = await capture();
assert.deepEqual([...row.colors],["#000000","#0000ff"]);
assert.equal(row.decoration,"decoration");
assert.equal(row.effect,"effect");
assert.equal(row.nameplate,"plate");
assert.equal(row.avatar.type,"image/webp");
assert.equal(row.banner.size,5);
assert(!("bio" in row || "email" in row));
assert.deepEqual(requested,["avatars","banners"].map(k=>"https://cdn.discordapp.com/"+k+"/123/"+hash+".webp?size=512"));
user.avatar="../bad";await assert.rejects(capture,/Invalid image/);
user.avatar=hash;
profile.userId="321";await assert.rejects(capture);
profile.userId="123";
assert.equal(requested.length,2);
response=async()=>({ok:true,blob:async()=>new Blob(["bad"],{type:"text/html"})});
await assert.rejects(capture,/Unexpected/);
response=async()=>{
    user={id:"321"};
    return {ok:true,blob:async()=>row.avatar};
};
await assert.rejects(capture,/Account changed/);
assert.equal(requested.length,4);
keeper.default.stop();
console.log("FileSplitter byte round-trip, invalid batches, ProfileKeeper privacy, artwork validation and account changes passed");
