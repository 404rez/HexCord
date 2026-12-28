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
let serverButton;
const events=[];
const channel={id:"example",type:11,guild_id:"g",name:"general"};
const interactions=Object.fromEntries(["ClickSparkles","ElementHighlighter","MediaPlaybackSpeed"].map(n=>[n,{start(){},stop(){}}]));
const separateSuites = ["appearance","media","paths09","work09","chat09","text09","audio09","visuals09","people09","alerts09","extras09","local09","tools09","messages09", "chat10", "visuals10", "paths10", "core10", "chat11", "visuals11", "paths11", "core11", "core12", "chat12", "visuals12", "paths12", "chat13", "paths13", "visuals13", "core13", "chat14", "media14", "visuals14", "core14", "chat15", "media15", "profile15", "core15", "safe16", "media16", "catalog17", "backlog18", "backlog19", "backlog20", "backlog21", "backlog22"].flatMap(family=>Object.keys(JSON.parse(readFileSync("catalog/"+family+".json","utf8"))));
const diagnosticHost={plugins:{},isPluginEnabled:name=>name!=="Inactive"};
let focused = true, muted = false, typists = { self: 1 };
const stubs = {
    "@api/Settings":{definePluginSettings:defs=>({store:Object.fromEntries(Object.entries(defs).map(([k,v])=>[k,v.default??v.options?.find(o=>o.default)?.value]))})},
    "@api/ChatButtons":{ChatBarButton:"button"},
    "@api/PluginManager":diagnosticHost,
    "@api/Notifications":{showNotification(){}},
    "@api/DataStore":{get:async()=>[],update:async()=>{}},
    "@api/MessageEvents":{addMessagePreSendListener:fn=>fn,removeMessagePreSendListener:()=>true},
    "@components/ConfirmModal":{ConfirmModal:"modal"},
    "@components/Button":{Button:"button"},
    "@components/ErrorBoundary":{wrap:fn=>fn},
    "../../hexcord/interactions":interactions,
    "@api/ServerList":{ServerListRenderPosition:{Above:1},addServerListElement:(_,fn)=>{serverButton=fn;},removeServerListElement:(_,fn)=>{assert.equal(serverButton,fn);serverButton=null;}},
    "@components/Icons":{SearchIcon:"svg"},
    "@utils/discord": {openUserProfile:id=>events.push(id),copyWithToast: value=>clipboard.push(value)},
    "@webpack/common": {
        SelectedChannelStore:{addChangeListener(){},removeChangeListener(){},getChannelId(){}},
        closeModal(){}, useStateFromStores:(_,fn)=>fn(),
        PrivateChannelSortStore:{getPrivateChannelIds:()=>["dm"]},
        TypingStore:{getTypingUsers:()=>typists},
        ChannelRouter:{transitionToChannel:id=>events.push(id)},
        UserGuildSettingsStore:{isGuildOrCategoryOrChannelMuted:()=>muted},
        showToast: alert=>alerts.push(alert),
        ChannelStore:{getChannel:id=>["example","12345678901234567"].includes(id)?channel:undefined,
            getMutableGuildChannelsForGuild:()=>[channel,{type:2,name:"Talk",id:"v"},{type:2,name:"Hidden",id:"h"}]},
        PresenceStore:{getActivities:()=>[{type:4,state:"go https://example.org/"}]},
        GuildRoleStore:{getSortedRoles:()=>[{position:1,id:"1",name:"New"},{position:3,id:"2",name:"Owner"}]},
        GuildStore:{getGuild:()=>({name:"Home",premiumSubscriberCount:5}),getGuilds:()=>({g:{id:"g",name:"Home"},other:{id:"other",name:"Elsewhere"}})},
        GuildMemberStore:{getMembers:()=>[{nick:"Sam",userId:"1",premiumSince:"2020",roles:["r"]}],getMember:()=>({joinedAt:"2025-01-02",roles:["1","2"]})},
        RelationshipStore:{isFriend:()=>true,isBlocked:()=>false,getSince:()=>"2023-02-01"},
        MessageStore:{getMessages:()=>({_array:[{id:"123",author:{id:"self"},timestamp:new Date(),attachments:[{filename:"a.png"}],messageReference:{channel_id:"example",message_id:"12345678901234567"}}]}),getMessage:()=>({author:{username:"Alice"},messageReference:{channel_id:"example",message_id:"a"}})},
        PermissionStore:{can:(_,c)=>c.id!=="h"},PermissionsBits:{VIEW_CHANNEL:1},
        VoiceStateStore:{getVoiceStatesForChannel:()=>({a:{},b:{}})},
        DraftStore:{getDraft:()=>"private"},DraftType:{ChannelMessage:1},
        UserStore:{addChangeListener(){},removeChangeListener(){},getCurrentUser:()=>({id:"self"})}, EmojiStore:{getGuildEmoji:()=>[{name:"smile",id:"3"}]},
        FluxDispatcher:{subscribe(){},unsubscribe(){},dispatch:e=>events.push(e.type)},
        UserProfileStore:{getUserProfile:()=>({themeColors:[0xff,0xff9000]})},
        Menu:{MenuItem:props=>props}
    },
    "@api/Commands": {
        ApplicationCommandOptionType:{USER:6,ROLE:8,STRING:3},RequiredMessageOption:{}, findOption:(opts,name)=>opts[name],
        ApplicationCommandInputType:{BUILT_IN:1,BUILT_IN_TEXT:2},
        sendBotMessage: (id,output)=>local.push(output.content)
    },
    "@api/MessageAccessories": {
        addMessageAccessory: (id, render) => {assert(!accessories.has(id));accessories.set(id,render);},
        removeMessageAccessory: id => accessories.delete(id)
    },
    "@components/Text": { Text: "text" },
    "@utils/types": Object.assign(def => def,{OptionType:{STRING:1,BOOLEAN:2,NUMBER:3,SELECT:4}})
};
const create = (component, props, ...children) =>
    component==="button"?props:typeof component === "function" ? component(props) : children.flat(Infinity).join("");
const read = file=>readFileSync(file,"utf8").replaceAll("\r\n","\n");
function load(path) {
    const code=read(path);
    assert(!/\b(fetch|XMLHttpRequest|WebSocket|eval|localStorage|navigator|child_process|getToken)\b/.test(code));
    const context = {
        performance:{memory:{usedJSHeapSize:10485760}},setTimeout:()=>1,clearTimeout(){},
        document:{hasFocus:()=>focused},window:{addEventListener(){},removeEventListener(){}},
        module:{exports:{}},create,VERSION:"test-host",IS_WEB:false,TextDecoder,atob,URL,URLSearchParams,
        require(id){
            if (id === "./style.css?managed") return read(resolve(path,"../style.css"));
            assert(Object.hasOwn(stubs,id),id);
            return stubs[id];
        }
    };
    runInNewContext(transformSync(code,{loader:"tsx",jsxFactory:"create",format:"cjs"}).code, context);
    return context.module.exports;
}
for(const [name,id] of [["math","./math"],["tools","./tools"],["command","../../hexcord/command"],["badges","../../hexcord/badges"]]){
    const path=join(base,"src/hexcord",name+".ts");
    assert.equal(read(path),read("overlay/logic/"+name+".ts"));
    stubs[id]=load(path);
}
for(const n of ["details","library"]){
    const file=join(base,"src/hexcord",n+".tsx");
    assert.equal(read(file),read("overlay/logic/"+n+".tsx"));
    stubs["../../hexcord/"+n]=load(file);
}
const menuPath=join(base,"src/hexcord/copyMenu.tsx");
assert.equal(read(menuPath),read("overlay/logic/copyMenu.tsx"));
stubs["../../hexcord/copyMenu"]=load(menuPath);
stubs["../../hexcord/composer"]=load(join(base,"src/hexcord/composer.tsx"));
for (const name of readdirSync(join(base,"src/userplugins"))) {
    const dir=join(base,"src/userplugins",name);
    const file=readdirSync(dir).find(f=>/^index\.tsx?$/.test(f));
    if (separateSuites.includes(name)) continue; // Exercised in dedicated offline browser suites.
    if (name==="EsharqDiagnostics" || name==="AutoJumpToMessage" || Object.hasOwn(JSON.parse(read("overlay/ports.json")),name))
        assert.equal(read(join(dir,file)),read(join("userplugins",name,file)));
    const exports=load(join(dir,file));
    if(name==="EsharqDiagnostics"){
        diagnosticHost.plugins={
            Active:{name:"Active",started:true,flux:{EXAMPLE(){}},patches:[{}],commands:[{name:"cmd"}],chatBarButton:{}},
            Inactive:{name:"Inactive",started:false}
        };
        const report=exports.snapshot();
        assert.equal(report.rows.length,1);
        assert.equal(report.rows[0].total,4);
        assert.equal(report.heap,10);
        assert.equal(report.rows[0].details.join(","),"EXAMPLE,/cmd,Chat button");
    }
    const plugin=exports.default;
    assert(!registry.has(plugin.name));
    assert(!plugin.enabledByDefault && !plugin.required && (!plugin.flux || plugin.name==="AutoJumpToMessage"));
    const ports=JSON.parse(read("overlay/ports.json"));
    assert.equal(!!plugin.patches, Object.hasOwn(ports,plugin.name));
    for(const patch of plugin.patches??[]){
        assert(patch.find);
        for(const rule of [patch.replacement].flat()){
            assert(rule.match.source && ["string","function"].includes(typeof rule.replace));
        }
    }
    registry.set(plugin.name,plugin);
    plugin.start?.();
    for(const cmd of plugin.commands??[]){
        assert(!commands.has(cmd.name));
        commands.set(cmd.name,cmd);
    }
}
assert.equal(registry.size+separateSuites.length,733);
assert.equal(commands.size,50);
for (const [plugin, id] of [["Annoiler","annoil"],["Nyaaa","nyaaa"],["BetterCommands","refreshcommands"],["RemindMe","remindme"]]) {
    const dir=join(base,"src/userplugins",plugin);
    const code=read(join(dir,readdirSync(dir).find(f=>/^index\.tsx?$/.test(f))));
    assert(code.includes('name: "' + id + '"'));
    assert(!commands.has(id));
}
assert.equal(accessories.size,19);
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
    ["ship","Sky | Sun","Just for fun"],["vibe","Dream","Dream / "],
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
    if(key==="word-count"||key.startsWith("hc-"))continue;
    assert.equal(fn({}),null);
    assert(fn({message,channel:{type:11}}),key);
}
const ref={channel_id:"example",message_id:"a"};
const cases={
    MarkdownTables:["Name|Rank\n---|---\nBob|1","Bob"],
    LocalTimes:["12:30 UTC","local"], MessageColors:["#abcdef","#ABCDEF"],
    IDTranslater:["12345678901234567","#general"],
    BetterJoinedDate:["","2025-01-02"], FriendsSince:["","2023-02-01"],
    ShowRolesInChat:["","Owner"],ReplyChain:["","Alice",{messageReference:ref}],
    BetterForwardMeta:["","Home",{messageReference:ref,messageSnapshots:[{}]}],
    RichMagnetLinks:["magnet:?xt=abc&dn=Hello+World","Hello World"],
    SuspiciousLinks:["[good.org](https://other.org)","other.org"],
    AntiRickRoll:["https://youtu.be/dQw4w9WgXcQ","Rickroll"]
};
for(const [name,[content,expected,extra]] of Object.entries(cases)){
    const fn=accessories.get("hc-"+name);
    assert.equal(fn({}),null);
    assert.equal(fn({message:{}}),null);
    const output=fn({message:{...message,channel_id:"example",content,...extra}});
    assert(output?.includes(expected),name);
    if(name==="ReplyChain")assert.equal(output.split("Alice").length,2);
}
for(const [name,content] of [["LocalTimes","25:00 UTC"],["MessageColors","||#abcdef||"],["MarkdownTables","a|b\n---|---\nc"],["SuspiciousLinks","[a.org](https://a.org)"]])
    assert.equal(accessories.get("hc-"+name)({message:{content}}),null);
for(const [name,args,expected] of [
    ["versions",{},"test-host"],["inrole",{role:"r"},"Sam"],["boosts",{},"5"],
    ["sharedmembers",{query:"other"},"servers · 1"],["sharedmembers",{query:"g"},"another server"],
    ["voicefind",{query:"talk"},"Talk"],["voicefind",{query:"hidden"},"No matching"],
    ["mystats",{},"1 today"],["gallery",{},"/g/example/123"],
    ["findreply",{query:"12345678901234567"},"/g/example/123"],["findreply",{query:"abc"},"message ID"]
]){
    await commands.get(name).execute(args,{channel});
    const result=local.pop();
    assert(result.includes(expected),name+" "+result);
}
serverButton().onClick();
assert.equal(events.pop(),"QUICKSWITCHER_SHOW");
for(const [name,expected] of [["mutuals","Home"],["drafts","#general"],["voicecount","Talk"]]){
    await commands.get(name).execute({user:id},{channel});
    const result=local.pop();
    assert(result.includes(expected)&&!result.includes("Hidden")&&!result.includes("private"));
}
await commands.get("profile").execute({user:id},{channel});
assert.equal(events.pop(),id);
await commands.get("icons").execute({},{channel});
assert.equal(JSON.parse(clipboard.pop())[0].name,"smile");
stubs["@webpack/common"].PermissionStore.can=()=>false;
assert.equal(accessories.get("hc-IDTranslater")({message:{channel_id:"example",content:"12345678901234567"}}),null);
const avatar="https://cdn.discordapp.com/avatars/"+id+"/a_b.webp?size=1024";
const media="https://cdn.discordapp.com/attachments/1/2/test.png";
const target={user:{id,getAvatarURL:()=>avatar},message:{attachments:[{url:media}],stickerItems:[{id,format_type:1},{id,format_type:1}]}};
for(const [name,expected] of [
    ["CopyStatusUrls","https://example.org/"],["CopyMediaLink",media],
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
const jump=registry.get("AutoJumpToMessage").flux.RPC_NOTIFICATION_CREATE;
const marker=events.length;
jump({channelId:"example"});
focused=false;
muted=true;
jump({channelId:"example"});
muted=false;
jump({channelId:"missing"});
assert.equal(events.length,marker);
jump({channelId:"example"});
assert.equal(events.pop(),"example");
focused=true;
const home=registry.get("HomeTyping");
assert.equal(home.isTyping(),false);
typists.other=1;
assert.equal(home.isTyping(),true);
const popout=registry.get("NoStreamPopout");
assert(popout.hideAll && !popout.hideOwnStream && !popout.hidePopoutButton);
popout.settings.store.hideMode="ownStream";
popout.settings.store.hidePopoutButton=true;
assert(!popout.hideAll && popout.hideOwnStream && popout.hidePopoutButton);

// Discord's minified identifiers vary. Exercise the actual replacement rules
// on isolated synthetic fragments, without loading any remote modules.
function transformFixture(name,source,index=0) {
    for(const rule of [registry.get(name).patches[index].replacement].flat()){
        const match=new RegExp(rule.match.source.replaceAll("\\i","(?:[A-Za-z_$][\\w$]*)"),rule.match.flags);
        assert(match.test(source),name+" "+match);
        source=source.replace(match,rule.replace);
    }
    return source;
}
assert.equal(transformFixture("NoDraftLengthLimit","let a=b(42).CS1+500"),"let a=Number.MAX_SAFE_INTEGER");
assert.equal(transformFixture("NoDraftLengthLimit","c.length>4500&&(c=c.substr(0,4500))"),"c.length>Number.MAX_SAFE_INTEGER&&(c=c.substr(0,4500))");
assert.equal(transformFixture("DisableCompression","static async tryConvertToWebP(a,b){work(a,b)}"),"static async tryConvertToWebP(a,b){return;work(a,b)}");
assert.equal(transformFixture("BetterPollDetails","canRemoveVote:a&&b,canShowVoteCounts:c,secondaryAction:d,tertiaryAction:e"),
    "canRemoveVote:a&&b,canShowVoteCounts:true,secondaryAction:d,tertiaryAction:void 0");
assert.match(transformFixture("NoStreamPopout",'return (0,a.jsxs)("div",{'),/if\(\$self.hideAll\)return null/);
assert.match(transformFixture("NoStreamPopout","render(){let{channel:a}=b}renderPopoutIcon=()=>x",1),/hideOwnStream.*hidePopoutButton\?null:x/);
assert.match(transformFixture("HomeTyping","if(null==x)return null;BUTTON_HOME,children:(0,a.jsx)(b,{})"),/isTyping\(\).*renderTypingIcon\(\) : \(0,a.jsx\)\(b,{}\)/);
const multiline=transformFixture("NewlinesInCommands","case K.a.TAB:if(null!=editor.selection&&test(event))A.b.insertText(editor,'x');");
assert(multiline.includes("case K.a.ENTER:") && multiline.includes("event.shiftKey") && multiline.includes("A.b.insertText(editor,'\\n')"));
const invite=transformFixture("InviteDefaults","maxAge:a??b??c,maxUses:null!=x&&0!==y?z:i.value,temporary:a??!1");
assert.equal(invite,"maxAge:$self.settings.store.inviteDuration,maxUses:$self.settings.store.maxUses,temporary:$self.settings.store.temporaryMembership");
assert.equal(registry.get("InviteDefaults").settings.store.inviteDuration,604800);
const timeouts=registry.get("CustomStatusTimeouts");
timeouts.settings.store.extraMinutes="1, 1, -3, 0, 0.5, 600, invalid";
const rows=timeouts.buildTimeouts([{duration:60000},{duration:undefined}]);
assert.equal(rows[0].duration,undefined);
assert.equal(rows.filter(row=>row.duration===60000).length,1);
assert(rows.some(row=>row.duration===15000 && row.label()==="For 15 Seconds"));
assert(!rows.some(row=>row.duration<=0));
assert.equal(transformFixture("CustomStatusTimeouts","[{duration:0,label:()=>f(#{intl::DURATION_FOREVER})}]"),
    "$self.buildTimeouts([{duration:0,label:()=>f(#{intl::DURATION_FOREVER})}])");
assert.equal(transformFixture("NotificationTitle","{icon:a,title:t,body:b,emoji:e}"),"($self.makeTitle({icon:a,title:t,body:b,emoji:e},...arguments))");
const title=registry.get("NotificationTitle");
stubs["@webpack/common"].RelationshipStore.getNickname=()=>null;
const author={id:"alex",username:"Alex"};
const result=title.makeTitle({title:"Alex",body:"test"},channel,{author,referenced_message:{author:{username:"Sam"}}},author);
assert.equal(result.title,"Alex → Sam · #general · Home");
assert.equal(title.makeTitle({title:"Redacted",body:"..."},channel,{author},author).title,"Redacted");
for(const p of registry.values())p.stop?.();
assert.equal(accessories.size,0);
assert.equal(serverButton,null);
const css=[...registry.values()].filter(p=>p.managedStyle).map(p=>p.managedStyle);
assert.equal(new Set(css).size,47);
for(const style of css) assert(!/@import|url\s*\(|expression\s*\(/i.test(style));
for(const path of ["renderer.js","extension.js","vencordDesktopRenderer.js"]){
    const bundle=read(join(base,"dist",path));
    const map=JSON.parse(read(join(base,"dist",path+".map")));
    const loader=map.sourcesContent[map.sources.indexOf("import-plugins:~plugins")];
    const registered=new Set();
    for(const [,binding,dir] of loader.matchAll(/import (p\d+) from "\.\/userplugins\/([^"]+)";/g)){
        assert(loader.includes("["+binding+".name]:"+binding+","),path+" skipped "+dir);
        assert(map.sources.some(file=>file.includes("/userplugins/"+dir+"/index.")),dir);
        registered.add(dir.toLowerCase());
    }
    assert.deepEqual(registered,new Set([...registry.keys(),...separateSuites].map(n=>n.toLowerCase())));
    for(const id of [...registry.keys(),...separateSuites])assert(bundle.includes(id),id+" missing from "+path);
    assert(bundle.includes("Filter by source or behavior") && bundle.includes("pd-shell"));
}
const sidebar = read(join(base, "src/plugins/_core/settings.tsx"));
assert.match(sidebar, /customEntries\.map\(buildEntry\),\s*buildEntry\(\{\s*key: "hexcord_larp",\s*title: "Larp",\s*Component: LarpTab,\s*Icon: LarpIcon\s*\}\),\s*\]\.filter/);
assert.match(sidebar, /key: "vencord_main",\s*title: "HexCord",\s*panelTitle: "HexCord Settings"/);
const commandNames = new Set(commands.keys());
const ts = requireBase("typescript");
for (const name of separateSuites) {
    const dir = join(base, "src/userplugins", name);
    const file = join(dir, readdirSync(dir).find(f => /^index\.tsx?$/.test(f)));
    const ast = ts.createSourceFile(file, read(file), ts.ScriptTarget.Latest);
    const plugin = ast.statements.find(ts.isExportAssignment).expression.arguments[0];
    const fields = Object.fromEntries(plugin.properties.map(p => [p.name?.text, p.initializer]));
    for (const key of ["enabledByDefault", "required", "hidden"]) {
        if (name === "EnableStereo" && key === "enabledByDefault") {
            const expression = fields[key].getText(ast);
            assert.equal(runInNewContext(expression, {}), false);
            for (const desktop of [true, false])
                assert.equal(runInNewContext(expression, { IS_DISCORD_DESKTOP: desktop }), desktop);
            continue;
        }
        assert(!fields[key] || fields[key].kind === ts.SyntaxKind.FalseKeyword, name + " " + key);
    }
    if (!fields.commands) continue;
    const entries = ts.isArrayLiteralExpression(fields.commands)
        ? fields.commands.elements : fields.commands.expression.expression.elements;
    for (const entry of entries) {
        const id = ts.isStringLiteral(entry) ? entry.text : ts.isCallExpression(entry)
            ? entry.arguments[0].text : entry.properties.find(p => p.name?.text === "name")?.initializer?.text;
        assert(id && !commandNames.has(id), name + " invalid or duplicate command /" + id);
        commandNames.add(id);
    }
}
assert.equal(commandNames.size, 77);
console.log("733 plugin entries in three bundles, 77 command names and HexCord sidebar checked");

// Canary calls these getters in shared components that also render non-HexCord panels.
for (const field of ["title", "panelTitle"])
    assert.ok(sidebar.includes(`useTitle: key === "hexcord_larp" ? larpTitle : () => ${field},`));
