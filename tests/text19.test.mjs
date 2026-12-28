// SPDX-License-Identifier: GPL-3.0-or-later
import assert from "node:assert/strict";
import { createHash } from "node:crypto";
import { existsSync, readFileSync } from "node:fs";
import { createRequire } from "node:module";
import { join, resolve } from "node:path";
import { runInNewContext } from "node:vm";

const root = resolve(process.argv[2]);
const { transformSync } = createRequire(join(root,"package.json"))("esbuild");
const src = readFileSync(join(root,"src/hexcord/text19.tsx"),"utf8");
const module = { exports:{} };
let callback, preview, clipboard;
const modules = {
    "./messageTools":{
        registerMessageTool(name,fn) {
            assert(!callback);
            callback=fn;
            return () => {callback=null;};
        },
        previewText(...args){preview=args;}
    },
    "@utils/discord":{async copyWithToast(text){clipboard=text;}},
    "@webpack/common":{Menu:{MenuItem:"item"},React:{createElement:(_,props,...children)=>({...props,children:children.flat()})},showToast:assert.fail}
};
runInNewContext(transformSync(src,{loader:"tsx",format:"cjs"}).code, { module, require:k=>modules[k], Math:Object.assign(Object.create(Math),{random:()=>0}) });
const {activateText19}=module.exports;
const cases={
    SmartCapitalization:["hi. hello!\n!help\na.txt test","Hi. Hello!\n!help\na.txt test","Hi. Hello!\n!help\na.txt test."],
    WrittenNumbers:["N42;; -302.04 1500 <@23> https://a.co/42","Forty-two minus three hundred two point zero four one thousand five hundred <@23> https://a.co/42"],
    SpeakSoftly:["Hello\n\n-# Already","-# Hello\n\n-# Already"],
    StupidText:["Hi","H-hi...\\~"],
    FlipText:["ab <@42>","<@42> qɐ"],
    Decap:["Hello World! API \x60Code\x60","hello world! API \x60Code\x60"],
    Meow:["msg","meow","woof"],
    ChangeDiscordLink:["https://discord.com/channels/@me/1","https://canary.discord.com/channels/@me/1","https://ptb.discord.com/channels/@me/1"],
    AttributedQuoter:["a\nb","> a\n> b\n— Jo\n"]
};
const manifest=JSON.parse(readFileSync(new URL("../catalog/text19.json",import.meta.url)));
assert.equal(manifest.length,Object.keys(cases).length);
for(const {name,path,sha} of manifest){
    const file=join(root,"../addons19",name);
    const source=existsSync(file)?readFileSync(file,"utf8"):await fetch("https://raw.githubusercontent.com/"+path).then(r=>r.text());
    assert.equal(createHash("sha256").update(source).digest("hex"),sha);
    assert.throws(()=>activateText19(name,""));
    const stop=activateText19(name,source);
    const children=[];
    const [content,...expected]=cases[name];
    const message={id:"1",channel_id:"2",content,author:{globalName:"Jo"}};
    for(const extra of [{blocked:true},{content:"||hidden||"},{content:"a".repeat(8001)}]) callback(children,{message:{...message,...extra}});
    assert.equal(children.length,0);
    callback(children,{message});
    const items=children[0].children;
    assert.equal(items.length,expected.length*2);
    for(const [i,value] of expected.entries()){
        items[2*i].action();
        assert.deepEqual(preview,[name,"2","1",content,value]);
        items[2*i+1].action();
        assert.equal(clipboard,value);
    }
    stop();
    assert(!callback);
}
console.log(manifest.length,"shared text tools passed source, preview, clipboard, filtering and disposal checks");
