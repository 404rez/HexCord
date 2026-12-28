// SPDX-License-Identifier: GPL-3.0-or-later
import assert from "node:assert/strict";
import { createRequire } from "node:module";
import { readFileSync, existsSync } from "node:fs";
import { createHash } from "node:crypto";
import { resolve, join } from "node:path";
import { runInNewContext } from "node:vm";

const root=resolve(process.argv[2]);
const {transformSync}=createRequire(join(root,"package.json"))("esbuild");
const {code}=transformSync(readFileSync("overlay/logic/action18.tsx","utf8"),{format:"cjs",loader:"tsx",jsxFactory:"jsx"});
const fixtures={
    CopyDMChannelID:"label: 'Copy DM Channel ID'",
    CopyEmbed:'label={`Copy Embed`}',
    AvatarDownloader:'label="Download Avatar" label="Download Server Avatar"',
    UnifiedCopy:'const selectors = ["code.inline","div","span"];',
    DestinyLFGJoinInviteCopier:"'/join' ? '/unirse' : '/invitar' ".repeat(4)
};
const patches=new Map(),copies=[],downloads=[];
const add=(nav,fn)=>patches.set(nav,fn);
function remove(nav,fn){assert.equal(patches.get(nav),fn);patches.delete(nav);}
const dependencies={
    "@api/ContextMenu":{addContextMenuPatch:add,removeContextMenuPatch:remove},
    "@utils/discord":{async copyWithToast(text){copies.push(text);}},
    "@utils/web":{saveFile:file=>downloads.push(file.name)},
    "@webpack/common":{Menu:{},GuildMemberStore:{getMember:()=>({avatar:"a_"+"a".repeat(32)})},ChannelStore:{getDMFromUserId:id=>id==="42"?"77":null}}
};
const module={exports:{}};
class Element {closest(s){return s.includes("code.inline")?{childNodes:[{tagName:"STRONG",childNodes:[{nodeType:3,textContent:"word"}]}]}:null;}}
runInNewContext(code,{module,require:key=>dependencies[key],jsx:(_,props,...children)=>({...props,children:children.flat()}),
    Element,document:{addEventListener:add,removeEventListener:remove},window:{getSelection:()=>null},
    AbortController,AbortSignal,File,fetch:async(url,options)=>{
        assert.match(url,/^https:\/\/cdn.discordapp.com\//);assert.equal(options.credentials,"omit");
        return new Response("data",{headers:{"Content-Type":"image/png"}});
    }});
for(const {name,sha} of JSON.parse(readFileSync("catalog/action18.json","utf8"))){
    const file=join(root,"../addons18",name);
    if(existsSync(file))assert.equal(createHash("sha256").update(readFileSync(file)).digest("hex"),sha);
    const stop=module.exports.activateAction18(name,existsSync(file)?readFileSync(file,"utf8"):fixtures[name]);
    assert.equal(patches.size,1);
    const patch=[...patches.values()][0], rows=[];
    if(name==="UnifiedCopy"){
        patch({button:0,target:new Element()});
        assert.equal(copies.at(-1),"**word**");
    }else{
        patch(rows,{});assert.equal(rows.length,0);
        patch(rows,{user:{id:"42"},guildId:"17",message:{embeds:[{rawTitle:"title",fields:[{name:"tag",value:"123"}]}],content:"/invite Bob#1234"}});
        switch(name){
            case "CopyDMChannelID":rows[0].action();assert.equal(copies.at(-1),"77");break;
            case "CopyEmbed":
                rows[0].children[0].action();assert.equal(copies.at(-1),"title\ntag\n123");
                rows[0].children[1].action();assert.equal(JSON.parse(copies.at(-1))[0].rawTitle,"title");break;
            case "AvatarDownloader":
                rows.forEach(row=>row.action());await new Promise(resolve=>setImmediate(resolve));
                assert.deepEqual(downloads,["42.png","42-server.gif"]);break;
            case "DestinyLFGJoinInviteCopier":
                assert.equal(rows[0].children.length,5);
                rows[0].children[1].action();assert.equal(copies.at(-1),"/invitar Bob#1234");break;
            default:assert.fail(name);
        }
    }
    stop();assert.equal(patches.size,0);
    const count=copies.length;rows[0]?.action?.();assert.equal(copies.length,count);
}
console.log("Community clipboard, avatar and teardown tests passed.");
