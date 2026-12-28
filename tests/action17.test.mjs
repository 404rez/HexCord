// SPDX-License-Identifier: GPL-3.0-or-later
import assert from "node:assert/strict";
import { createRequire } from "node:module";
import { readFileSync, existsSync } from "node:fs";
import { createHash } from "node:crypto";
import { resolve, join } from "node:path";
import { runInNewContext } from "node:vm";

const root=resolve(process.argv[2]);
const require=createRequire(join(root,"package.json"));
const {transformSync}=require("esbuild");
const code=readFileSync(join(root,"src/hexcord/action17.tsx"),"utf8");
const {code:compiled}=transformSync(code,{format:"cjs",loader:"tsx",jsxFactory:"jsx"});
const fixtures={
    SteamDBSearch:"window.open('https://steamdb.info/search/?a=app&q=')",
    CopyImagePNG:'label="Copy Image (PNG)" const CDN_URL = "cdn.discordapp.com"',
    CopyServerIcon:'label: "Copy Icon URL"',
    CopyMentions:'"Copy Role Mention" "Copy Channel Mention" "Copy Thread Mention"',
    SelectionWordCount:'id="vc-word-count"',
    HideRoleBadges:'label="Hide Role Badges"',
    RevealURL:"[id*='message-content']"
};
const registry=JSON.parse(readFileSync("catalog/action17.json","utf8"));
const listeners=new Set(),patches=new Map(),copies=[],links=[],images=[],requests=[];
let guild="10",selection="",style,tag,observer;
const account={
    getGuildId:()=>guild,
    addChangeListener:fn=>listeners.add(fn),
    removeChangeListener:fn=>listeners.delete(fn)
};
const handlers={
    "@api/ContextMenu":{
        addContextMenuPatch(nav,fn){for(const n of [nav].flat()){assert(!patches.has(n));patches.set(n,fn);}},
        removeContextMenuPatch(nav,fn){for(const n of [nav].flat()){assert.equal(patches.get(n),fn);patches.delete(n);}}
    },
    "@utils/discord":{async copyWithToast(value){copies.push(value);}},
    "@webpack/common":{Menu:{},SelectedGuildStore:account,GuildRoleStore:{getRole:(id,r)=>id==="10"&&r==="23"},showToast(){}}
};
const link=Object.assign(new URL("https://example.org/test?secret=123#fragment"),{
    isConnected:true,matches:()=>true,textContent:"Interesting",after:el=>tag=el
});
const document={
    getSelection:()=>selection,
    head:{append:n=>style=n},
    createElement:()=>({style:{},remove(){this.removed=true;},getContext:()=>({drawImage(){}}),toBlob:cb=>cb("png")}),
    querySelectorAll:selector=>selector.includes("message-content")?[link]:[],body:{}
};
let oversized=false, decodes=0;
const module={exports:{}};
runInNewContext(compiled,{
    module,require:id=>{assert(id in handlers);return handlers[id];},
    jsx:(_,props)=>props,document,window:{getSelection:()=>selection,open:(...args)=>links.push(args)},
    MutationObserver:class {observe(){observer=this;}disconnect(){this.dead=true;}},
    AbortController,AbortSignal,URL,Blob,
    async fetch(url,options){
        assert.equal(options.credentials,"omit");assert.equal(options.redirect,"error");
        requests.push(String(url));
        const data=new Uint8Array(30);
        data.set(Buffer.from("RIFF....WEBPVP8X"));
        if(oversized)data.fill(255,24);
        return new Response(data,{headers:{"content-type":"image/webp"}});
    },
    createImageBitmap:async()=>{decodes++;return {width:1,height:2,close(){}};},
    ClipboardItem:class {constructor(data){this.data=data;}},
    navigator:{clipboard:{write:async data=>images.push(data[0].data["image/png"])}}
});
const {activateAction}=module.exports;
function render(nav,props={}){
    const children=[];
    patches.get(nav)(children,props);
    return children[0];
}
for(const {name,sha} of registry){
    const file=join(root,"../addons17",name);
    const source=existsSync(file)?readFileSync(file,"utf8"):fixtures[name];
    if(existsSync(file))assert.equal(createHash("sha256").update(source).digest("hex"),sha);
    const stop=activateAction(name,source);
    switch(name){
        case "SteamDBSearch":{
            assert(!render("message"));
            selection="C++ & x?";
            const button=render("message");assert.equal(links.length,0);
            button.action();
            assert.deepEqual(links[0],["https://steamdb.info/search/?a=app&q=C%2B%2B%20%26%20x%3F","_blank","noopener,noreferrer"]);
            selection="";stop();button.action();assert.equal(links.length,1);
            break;
        }
        case "CopyImagePNG":{
            assert(!render("image-context",{src:"https://outside.test/image.png"}));
            assert(!render("message",{itemSrc:"https://cdn.discordapp.com/attachments/1/2/file.exe"}));
            render("message",{itemSrc:"https://media.discordapp.net/attachments/1/2/example.webp?width=2&ex=sample"}).action();
            await new Promise(resolve=>setImmediate(resolve));
            assert.deepEqual(requests,["https://cdn.discordapp.com/attachments/1/2/example.webp?ex=sample"]);
            assert.deepEqual(images,["png"]);
            oversized=true;
            render("message",{itemSrc:"https://cdn.discordapp.com/attachments/1/2/big.webp"}).action();
            await new Promise(resolve=>setImmediate(resolve));
            assert.equal(decodes,1);stop();break;
        }
        case "CopyServerIcon":{
            assert(!render("guild-context",{guild:{}}));
            const url="https://cdn.discordapp.com/icons/1/sample.png";
            render("guild-context",{guild:{icon:"sample",getIconURL:()=>url}}).action();
            assert.equal(copies.at(-1),url);stop();break;
        }
        case "CopyMentions":{
            assert(!render("channel-context",{channel:{id:"22"}}));
            assert(!render("channel-context",{channel:{id:"22",guild_id:"10",type:4}}));
            render("thread-context",{channel:{id:"22",guild_id:"10",isThread:()=>true}}).action();
            assert.equal(copies.at(-1),"<#22>");
            assert(!render("dev-context",{id:"10"}));
            render("dev-context",{id:"23"}).action();
            assert.equal(copies.at(-1),"<@&23>");stop();break;
        }
        case "HideRoleBadges":{
            render("guild-context",{guild:{id:"10"}}).action();assert.match(style.textContent,/roleIcon/);
            guild="11";listeners.forEach(fn=>fn());assert.equal(style.textContent,"");
            stop();assert(style.removed);assert(!listeners.size);break;
        }
        case "RevealURL":{
            assert.equal(tag.textContent," (https://example.org/test)");
            stop();assert(tag.removed&&observer.dead);break;
        }
        case "SelectionWordCount":{
            selection="one 🙂";
            assert.match(render("message").label,/2 words · 5 characters/);
            selection="";
            assert.match(render("message",{message:{messageSnapshots:[{message:{content:"OK"}}]}}).label,/1 word · 2 characters/);
            stop();break;
        }
        default:assert.fail(name);
    }
    assert(!patches.size);
}
console.log(registry.length+" community actions passed menu, clipboard, selection, media, display and teardown fixtures.");
