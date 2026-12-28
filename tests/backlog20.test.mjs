// SPDX-License-Identifier: GPL-3.0-or-later
import assert from "node:assert/strict";
import {createRequire} from "node:module";
import {readFileSync} from "node:fs";
import {resolve,join} from "node:path";
import {runInNewContext} from "node:vm";

const root=resolve(process.argv[2]);
const {transformSync}=createRequire(join(root,"package.json"))("esbuild");
const tools=new Map();
let output,draft,jump,opened,saved;
const message={id:"123",channel_id:"42",content:"i dont dont know ! <@12345>",attachments:[
    {url:"https://cdn.discordapp.com/attachments/42/123/file.png",filename:"file.png",size:3,width:12},
    {url:"https://example.com/file.png",filename:"outside.png",size:3,width:12}
]};
const imports={
    "@utils/types":{__esModule:true,default:value=>value},
    "@utils/discord":{insertTextIntoChatInputBox:v=>draft=v},
    "@utils/web":{saveFile:f=>saved=f},
    "@webpack/common":{Menu:{},SelectedChannelStore:{getChannelId:()=>"42"},MessageActions:{jumpToMessage:v=>jump=v},showToast:assert.fail},
    "./messageTools":{registerMessageTool:(name,fn)=>{tools.set(name,fn);return ()=>tools.delete(name);},previewText:(_,channel,id,text,result)=>output=result}
};
function load(path){
    const module={exports:{}};
    const source=readFileSync(join(root,"src",path+".tsx"),"utf8");
    runInNewContext(transformSync(source,{format:"cjs",loader:"tsx",jsxFactory:"ui"}).code,{
        module,require:key=>{assert(Object.hasOwn(imports,key),key);return imports[key];},
        ui:(_,props)=>props,URL,File,AbortController,AbortSignal,window:{open:url=>opened=url},
        fetch:async()=>new Response("abc")
    });
    return module.exports;
}
const logic=imports["../../hexcord/catalog20"]=load("hexcord/catalog20");
assert.equal(logic.proofread("i dont dont know !"),"I don’t know!");
assert.equal(logic.proofread("`dont` https://test.com/dont"),"`dont` https://test.com/dont");
for(const name of Object.keys(JSON.parse(readFileSync("catalog/backlog20.json")))){
    const plugin=load("userplugins/"+name+"/index").default;
    assert.equal(plugin.name,name);
    plugin.start();
    const items=[];
    const render=tools.get(name);
    render(items,{message:{...message,blocked:true}});
    assert.equal(items.length,0);
    render(items,{message});
    assert(items.length>0,name);
    items[0].action();
    switch(name){
        case "BetterDownload":
            assert.equal(items.length,1);
            await new Promise(done=>setImmediate(done));
            assert.equal(await saved.text(),"abc");break;
        case "ImageSearch":assert.equal(items.length,2);assert.match(opened,/^https:\/\/tineye.com/);break;
        case "ViewRawVariant":assert(!JSON.parse(output).content.includes("12345"));break;
        case "Grammar":assert.match(output,/I don’t know!/);break;
        case "RepeatMessages":assert.equal(draft,"> "+message.content+"\n");break;
        case "MessageBookmarks":{
            const menu=[];
            render(menu,{message});
            menu[1].action();
            assert.equal(jump.messageId,"123");break;
        }
    }
    plugin.stop();
    assert.equal(tools.size,0);
}
console.log("Six 2.0 catalog tools passed");
