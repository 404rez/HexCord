// SPDX-License-Identifier: GPL-3.0-or-later
import assert from "node:assert/strict";
import { createHash } from "node:crypto";
import { existsSync, readFileSync } from "node:fs";
import { createRequire } from "node:module";
import { join, resolve } from "node:path";
import { runInNewContext } from "node:vm";

const root = resolve(process.argv[2]);
const { transformSync } = createRequire(join(root,"package.json"))("esbuild");
const src = readFileSync(join(root,"src/hexcord/text17.tsx"), "utf8");
const module = {exports:{}};
let clipboard, observer, current, node, style, capture;
const modules = {
    "@api/ContextMenu":{
        addContextMenuPatch(id,fn){assert(!current);current={id,fn};},
        removeContextMenuPatch(id,fn){assert.equal(current.fn,fn);assert.equal(current.id,id);current=null;}
    },
    "@utils/discord":{async copyWithToast(text){clipboard=text;}},
    "@webpack/common":{Menu:{MenuItem:"item"},React:{createElement:(_,props,...children)=>({...props,children:children.flat()})},showToast:assert.fail}
};
const document = {
    createElement(){return {remove(){style=null;}};},
    querySelectorAll(){return [node];},
    head:{append(value){style=value;}},
    addEventListener(type,fn){capture=fn;},
    removeEventListener(type,fn){assert.equal(capture,fn);capture=null;}
};
class Element {
    attr=new Map();
    closest(){return this;}
    querySelector(){return null;}
    querySelectorAll(){return [];}
    setAttribute(key,value){this.attr.set(key,value);}
    removeAttribute(key){this.attr.delete(key);}
    hasAttribute(key){return this.attr.has(key);}
    toggleAttribute(key,value){if(value)this.attr.set(key,"");else this.attr.delete(key);}
}
class MutationObserver {
    constructor(fn){observer=fn;}
    observe(){}
    disconnect(){observer=null;}
}
runInNewContext(transformSync(src,{loader:"tsx",format:"cjs",jsxFactory:"React.createElement"}).code,
    {module,require:k=>modules[k],document,MutationObserver,Element,HTMLElement:Element});
const {activateText}=module.exports;
const fixtures = {
    TimestampSender:[..."tTdDfFR"].map(t=>"case 'Type': char = \""+t+"\"").join(","),
    ReplaceTimestamps:[..."tTdDfFR"].map(t=>"prefix = '"+t+"'").join(","),
    TextToEmoji:[..."abcdefghijklmnopqrstuvwxyz0123456789?!"].map(c=>'.replace(/'+c+'/gm, "' + (c==="a"?"🇦 ":c) + '")').join(""),
    ChemWords:'let words = {"bacon":" Barium, Cobalt, Nitrogen"}',
    VideoLink:"https://discordapp.com/channels/",
    CopyCommandFormat:'label="Copy Command Format"',
    WordleBlocker:"(?:wordle|worldle) (?:connections|queens)",
    SpoilerRoulette:"default: 60"
};
function items(props){
    const arr=[];
    current.fn(arr,props);
    return arr;
}
for(const p of JSON.parse(readFileSync("catalog/text17.json","utf8"))){
    const cached = join(root,"..","addons17",p.name);
    const raw = existsSync(cached)?readFileSync(cached,"utf8"):null;
    if(raw)assert.equal(createHash("sha256").update(raw).digest("hex"),p.sha);
    const source=raw??fixtures[p.name];
    node=new Element();
    node.textContent="Wordle 1452 3/6";
    const stop=activateText(p.name,source);
    const message={content:"Bacon! Meet 12:00pm or 23:35. Not 26:99.",timestamp:1700000000000};
    if(current?.id==="message"){
        assert.equal(items({message:{...message,blocked:true}}).length,0);
        const item=items({message})[0];
        if(p.name==="ChemWords"){
            item.action();assert.match(clipboard,/Barium, Cobalt, Nitrogen!/);
        }else if(p.name==="TextToEmoji"){
            item.action();assert(clipboard.includes("🇦"));
        }else{
            assert.equal(item.children.length,7);
            item.children.at(-1).action();
            if(p.name==="TimestampSender")assert.equal(clipboard,"<t:1700000000:R>");
            else assert.match(clipboard,/Meet <t:\d+:R> or <t:\d+:R>\. Not 26:99\./);
        }
    }else if(p.name==="VideoLink"){
        const channel={type:2,guild_id:"123",id:"456"};
        items({channel})[0].action();assert.equal(clipboard,"https://discord.com/channels/123/456");
        assert(!items({channel:{...channel,type:0}}).length);
    }else if(p.name==="CopyCommandFormat"){
        const id="123456789012345678";
        assert(!items({id}).length);
        node.textContent="/hello world";capture({target:node});
        items({id})[0].action();assert.equal(clipboard,"</hello world:"+id+">");
    }else if(p.name==="SpoilerRoulette"){
        assert(node.hasAttribute("data-hc-roulette"));assert.match(style.textContent,/blur\(60px\)/);
    }else{
        assert(node.hasAttribute("data-hc-puzzle"));
        node.textContent="Ordinary conversation";
        observer([{target:node,addedNodes:[]}]);
        assert(!node.hasAttribute("data-hc-puzzle"));
    }
    stop();
    assert(!current&&!style&&!capture&&!observer&&!node.attr.size);
}
console.log("Text tools passed menu, transformation, display and removal fixtures");
