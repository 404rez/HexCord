// SPDX-License-Identifier: GPL-3.0-or-later
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { createRequire } from "node:module";
import { join, resolve } from "node:path";
import { runInNewContext } from "node:vm";
import { createDecipheriv, pbkdf2Sync } from "node:crypto";

const root = resolve(process.argv[2]);
const require = createRequire(join(root, "package.json"));
const { transformSync } = require("esbuild");
const manifest = JSON.parse(readFileSync("catalog/chat14.json", "utf8"));
let request;
const dialogs = new Map();
const imports = {
    "@utils/types": { __esModule: true, default: p => p, OptionType: {} },
    "@webpack/common": {
        openModal: (render, { modalKey }) => dialogs.set(modalKey, render),
        closeModal: key => dialogs.delete(key),
        RelationshipStore: { isBlockedOrIgnored: id => id === "ignored" }
    },
    "@api/Commands": {
        ApplicationCommandInputType: {BUILT_IN:1}, OptionalMessageOption: {name: "message"},
        findOption: (args,name,fallback) => args.find(a=>a.name===name)?.value ?? fallback
    },
    "@api/Settings": { definePluginSettings: defs => ({ store: {days:defs.days.default} }) },
    "@components/Button": {}, "@utils/discord": {}
};
const plugins = {};
for(const name of Object.keys(manifest)){
    const path = join("userplugins",name,"index.tsx");
    const source = readFileSync(path,"utf8");
    if(!process.argv.includes("--source")) assert.equal(readFileSync(join(root,"src",path),"utf8").replaceAll("\r",""),source.replaceAll("\r",""));
    const {code} = transformSync(source,{loader:"tsx",format:"cjs"});
    const module = {exports:{}};
    runInNewContext(code, {
        module, URL, crypto, btoa, atob, TextEncoder, TextDecoder, AbortSignal, AbortController, IS_WEB:true,
        fetch: (...args) => request(...args),
        require: id => {assert(Object.hasOwn(imports,id),id);return imports[id];}
    });
    const p = module.exports.default;
    assert.equal(p.name,name);
    assert(!p.enabledByDefault && !p.required);
    const open = Object.values(p.toolboxActions)[0];
    open(); assert.equal(dialogs.size,0);
    p.start();open();assert.equal(dialogs.size,1);
    p.flux.LOGOUT();assert.equal(dialogs.size,0);
    open();p.stop();assert.equal(dialogs.size,0);
    plugins[name]=module.exports;
}
const signal=new AbortController().signal;
const chat=plugins.ChatGPT.default;
assert.equal(chat.commands[0].inputType,1);chat.start();chat.commands[0].execute([{name:"message",value:"test"}]);assert.equal(dialogs.size,1);chat.stop();
request=async (url,opts)=>{
    assert.equal(url,"https://api.openai.com/v1/chat/completions");
    assert.equal(opts.redirect,"error");
    assert.equal(opts.credentials,"omit");
    assert(!opts.body.includes("fixture-key"));
    assert.deepEqual(JSON.parse(opts.body).messages,[{role:"system",content:"brief"},{role:"user",content:"hello"}]);
    return {ok:true,json:async()=>({choices:[{message:{content:"test response"}}]})};
};
assert.equal(await plugins.ChatGPT.ask("fixture-key","model","brief","hello",500,signal),"test response");
await assert.rejects(plugins.ChatGPT.ask("fixture-key","model","","hello",9000,signal));
const url="https://discord.com/api/webhooks/123456789012345678/"+"x".repeat(32);
const build=plugins.WebhookSend.build;
const post=build(url,"@everyone","Preview","text","#ff0000");
assert.equal(post.body.allowed_mentions.parse.length,0);
assert.equal(post.body.embeds[0].color,16711680);
assert(!JSON.stringify(post.body).includes(url));
for(const invalid of [url+"?thread_id=1",url.replace("discord.com","discord.com.example"),url.replace("https:","http:")])
    assert.throws(()=>build(invalid,"Hi","","","#999999"));
const secret="fixture passphrase";
const envelope=await plugins.EncryptedMessage.convert("hello world",secret);
assert.equal(await plugins.EncryptedMessage.convert(envelope,secret),"hello world");
const record=Buffer.from(envelope.slice(3,-3),"base64");
assert.equal(record[0],2);
const material=pbkdf2Sync(secret,record.subarray(5,37),record.readUInt32BE(1),32,"sha256");
const decipher=createDecipheriv("aes-256-gcm",material,record.subarray(37,49));
decipher.setAuthTag(record.subarray(-16));
decipher.setAAD(Buffer.from("Securecord:v2"));
assert.equal(Buffer.concat([decipher.update(record.subarray(49,-16)),decipher.final()]).toString(),"hello world");
await assert.rejects(plugins.EncryptedMessage.convert("a".repeat(1500),secret));
const rows=plugins.Summaries.topics(["hello world","ignored","hello reader","later"].map((content,id)=>({
    content,id,author:{id:content},timestamp:{getTime:()=>id===3?2000000:id}
})),0);
assert.equal(rows.length,2);
assert(rows[1].topic.startsWith("hello"));
assert(!rows[1].topic.includes("ignored"));
const sample="a".repeat(299)+"🙂".repeat(80);
const parts=plugins.TiktokTTS.chunks(sample);
assert(parts.every(p=>Buffer.byteLength(p)<=300));
assert.equal(parts.join(""),sample);
assert.throws(()=>plugins.TiktokTTS.chunks("a".repeat(2001)));

const file=new File(["fixture contents"],"fixture.txt");
const calls=[];
let destination="https://fixture.s3.amazonaws.com/upload";
request=async (url,opts)=>{
    assert.equal(opts.redirect,"error");
    assert.equal(opts.credentials,"omit");
    calls.push(opts);
    if(opts.method==="PUT"){
        assert.equal(url,destination);
        assert.equal(opts.headers,undefined);
        return {ok:true,headers:new Headers({ETag:"example"})};
    }
    assert(url.startsWith("https://anon.li/api/v1/drop"));
    assert(!opts.body.includes("fixture.txt"));
    assert.equal(opts.headers.Authorization,"Bearer test-only");
    return {ok:true,json:async()=>({data:{id:"drop",uploadUrls:{"1":destination}}})};
};
const link=await plugins.AnonLi.upload(file,"test-only",1,2,signal);
assert.equal(calls.length,4);
assert.equal(calls[3].method,"PATCH");
const key=Buffer.from(new URL(link).hash.slice(1),"base64url");
const iv=Buffer.from(JSON.parse(calls[1].body).iv,"base64url");
iv.writeUInt32BE(0,8);
const body=Buffer.from(calls[2].body);
const reader=createDecipheriv("aes-256-gcm",key,iv);
reader.setAuthTag(body.subarray(-16));
assert.equal(Buffer.concat([reader.update(body.subarray(0,-16)),reader.final()]).toString(),"fixture contents");
destination="http://127.0.0.1/test";
await assert.rejects(plugins.AnonLi.upload(file,"test-only",1,2,signal));
assert.equal(calls.length,6);
console.log("Six chat tools passed offline lifecycle, request, format interoperability and privacy fixtures.");
