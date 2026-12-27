import { strict as assert } from "node:assert";
import { readFileSync, readdirSync } from "node:fs";
import { createRequire } from "node:module";
import { resolve, join } from "node:path";
import { runInNewContext } from "node:vm";

const base = resolve(process.argv[2]);
const requireBase = createRequire(join(base,"package.json"));
const { transformSync } = requireBase("esbuild");
const registry = new Map(), accessories = new Map(), commands = new Map();
const local=[],clipboard=[],alerts=[];
const stubs = {
    "@utils/discord": {copyWithToast: value=>clipboard.push(value)},
    "@webpack/common": {
        showToast: alert=>alerts.push(alert),
        ChannelStore:{getChannel:id=>id==="example"?{type:11}:undefined},
        UserProfileStore:{getUserProfile:()=>({themeColors:[0xff,0xff9000]})},
        Menu:{MenuItem:props=>props}
    },
    "@api/Commands": {
        RequiredMessageOption:{}, findOption:(opts,name)=>opts[name],
        ApplicationCommandInputType:{BUILT_IN:1,BUILT_IN_TEXT:2},
        sendBotMessage: (id,output)=>local.push(output.content)
    },
    "@api/MessageAccessories": {
        addMessageAccessory: (id, render) => {assert(!accessories.has(id));accessories.set(id,render);},
        removeMessageAccessory: id => accessories.delete(id)
    },
    "@components/Text": { Text: "text" },
    "@utils/types": def => def
};
const create = (component, props, ...children) =>
    typeof component === "function" ? component(props) : children.flat(Infinity).join("");
const read = file=>readFileSync(file,"utf8").replaceAll("\r\n","\n");
function load(path) {
    const code=read(path);
    assert(!/\b(fetch|XMLHttpRequest|WebSocket|eval|localStorage|navigator|document|child_process|getToken)\b/.test(code));
    const context = {
        module:{exports:{}},create,TextDecoder,atob,
        require(id){
            if (id === "./style.css?managed") return read(resolve(path,"../style.css"));
            assert(Object.hasOwn(stubs,id),id);
            return stubs[id];
        }
    };
    runInNewContext(transformSync(code,{loader:"tsx",jsxFactory:"create",format:"cjs"}).code, context);
    return context.module.exports;
}
for(const [name,id] of [["math","./math"],["tools","./tools"],["command","../../prismdock/command"],["badges","../../prismdock/badges"]]){
    const path=join(base,"src/prismdock",name+".ts");
    assert.equal(read(path),read("overlay/logic/"+name+".ts"));
    stubs[id]=load(path);
}
const menuPath=join(base,"src/prismdock/copyMenu.tsx");
assert.equal(read(menuPath),read("overlay/logic/copyMenu.tsx"));
stubs["../../prismdock/copyMenu"]=load(menuPath);
for (const name of readdirSync(join(base,"src/userplugins"))) {
    const dir=join(base,"src/userplugins",name);
    const file=readdirSync(dir).find(f=>/^index\.tsx?$/.test(f));
    const plugin=load(join(dir,file)).default;
    assert(!registry.has(plugin.name));
    assert(!plugin.enabledByDefault && !plugin.required && !plugin.flux);
    const ports=JSON.parse(read("overlay/ports.json"));
    assert.equal(!!plugin.patches, Object.hasOwn(ports,plugin.name));
    for(const patch of plugin.patches??[]){
        assert(patch.find);
        for(const rule of [patch.replacement].flat()){
            assert(rule.match.source && typeof rule.replace==="string");
        }
    }
    registry.set(plugin.name,plugin);
    plugin.start?.();
    for(const cmd of plugin.commands??[]){
        assert(!commands.has(cmd.name));
        commands.set(cmd.name,cmd);
    }
}
assert.equal(registry.size,104);
assert.equal(commands.size,35);
assert.equal(accessories.size,7);
function run(id,message){
    local.length=0;
    return commands.get(id).execute({message},{channel:{id:"local"}});
}
const send = [
    ["leet", "Test", "7357"],
    ["expand", "brb", "be right back"],
    ["tidyspace", "one   two", "one two"],
    ["doubleemoji", "🌊", "🌊🌊"],
    ["escapeformat", "*hi*", "\\*hi\\*"],
    ["checklist", "one;two", "☐ one\n☐ two"],
    ["bold","Ab1!","𝐀𝐛𝟏!"],["vaporwave","A 中!","Ａ　中！"],["reverse","a👩‍💻","👩‍💻a"],
    ["lower","TEST","test"],["sentence","hey! new.","Hey! New."],["clap","a b","a 👏 b"],
    ["pdquote","a\nb","> a\n> b"],["smallcaps","Ab","ᴀʙ"],["spaceout","ab","a b"],
    ["tone","ok /j","ok (joking)"],["polltext","Q|A|B","**Q**\n1️⃣ A\n2️⃣ B"],
    ["pdcolor","red A","```ansi\n\x1b[31mA\x1b[0m\n```"],["starify","yes","｡ﾟ☆ yes ☆ﾟ｡"]
];
for(const [id,message,expected] of send){
    assert.equal(run(id,message).content,expected,id);
    assert.equal(local.length,0);
}
for(const [id,message,expected] of [
    ["channelname", "My Room", "my-room"],
    ["timestamp", "1700000000", "<t:1700000000:R>"],
    ["wiki", "ice cream", "ice%20cream"],
    ["readtime", "<t:1700000000:F>", "2023-11-14"],
    ["filesize", "1048576", "1.00 MiB"],
    ["splittext", "hello", "1. hello"],
    ["deeplink", "https://discord.com/channels/1/2", "discord://-/channels/1/2"],
    ["digits", "123456789", "123,456,789"],
    ["calc","2*(2+3) - -1","11"],["convert","32 f to c","0 c"],["convert","2.54 cm to in","1 in"],
    ["pdtime","Asia/Tokyo",":"],["pdmonth","2024-02","29"],["cleantext","a\u200bb","ab"],
    ["fixlinks","https://ptb.discord.com/channels/1/2/3","https://discord.com/channels/1/2/3"],
    ["googlethat","green tea","green%20tea"],["unpack64","SGVsbG8=","Hello"]
]){
    assert.equal(commands.get(id).inputType,1);
    assert.equal(run(id,message),null);
    assert(local[0].includes(expected),local[0]);
}
for(const [id,value] of [["calc","1/0"],["calc","1+Math.random()"],["convert","3 mi to h"],["polltext","a|b|b"],["reverse","ereh@"],["pdcolor","cyan `"],["lower","@EVERYONE"],["clap","a ".repeat(600)],["unpack64","!!!!"]]){
    assert.equal(run(id,value),null);
    assert.equal(local.length,1);
}
const render=accessories.get("word-count");
assert.equal(render({}),null);
assert.equal(render({message:{content:"a b c d e"}}),null);
assert.equal(render({message:{content:"a b c d e 🌻"}}),"6 words, 11 characters");
const id=String(BigInt(Date.now()-1420070400000-60000)<<22n);
const message={id,pinned:true,author:{id},attachments:[{filename:"strobe.mp4"}]};
for(const [key,fn] of accessories){
    if(key==="word-count")continue;
    assert.equal(fn({}),null);
    assert(fn({message,channel:{type:11}}),key);
}
const avatar="https://cdn.discordapp.com/avatars/"+id+"/a_b.webp?size=1024";
const media="https://cdn.discordapp.com/attachments/1/2/test.png";
const target={user:{id,getAvatarURL:()=>avatar},message:{attachments:[{url:media}],stickerItems:[{id,format_type:1},{id,format_type:1}]}};
for(const [name,expected] of [
    ["CopyProfileID","https://discord.com/users/"+id],["CopyMediaLink",media],
    ["CopyUserMention","<@"+id+">"],["AvatarGrabber",avatar],
    ["CopyProfileColors","#0000ff #ff9000"],["CopyStickerLinks","https://cdn.discordapp.com/stickers/"+id+".png"]
]){
    const menu=Object.values(registry.get(name).contextMenus)[0];
    const children=[];
    menu(children,{});
    assert.equal(children.length,0);
    menu(children,target);
    assert.equal(children.length,1);
    assert.equal(clipboard.length,0);
    await children[0].action();
    assert.equal(clipboard.pop(),expected);
}
assert.equal(alerts.length,0);
const blocked=[];
stubs["@utils/discord"].copyWithToast=async()=>{throw Error("denied");};
registry.get("CopyUserMention").contextMenus["user-context"](blocked,target);
await blocked[0].action();
assert.equal(alerts.pop()?.variant,"critical");
const invalid=[];
registry.get("AvatarGrabber").contextMenus["user-context"](invalid,{user:{id,getAvatarURL:()=>"https://example.com/image"}});
assert.equal(invalid.length,0);
assert.equal(accessories.get("pd-ChannelBadges")({message:{channel_id:"example"}}),"Public thread");
for(const p of registry.values())p.stop?.();
assert.equal(accessories.size,0);
const css=[...registry.values()].filter(p=>p.managedStyle).map(p=>p.managedStyle);
assert.equal(new Set(css).size,41);
for(const style of css) assert(!/@import|url\s*\(|expression\s*\(/i.test(style));
for(const path of ["renderer.js","extension.js","vencordDesktopRenderer.js"]){
    const bundle=read(join(base,"dist",path));
    for(const id of registry.keys())assert(bundle.includes(id),id+" missing from "+path);
    assert(bundle.includes("Plugin library") && bundle.includes("pd-shell"));
}
console.log("104 registrations · 35 commands, 7 badges, 41 styles, 6 clipboard actions, 15 patch definitions · 3 bundles checked");
