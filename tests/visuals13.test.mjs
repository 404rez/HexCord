import { strict as assert } from "node:assert";
import { readFileSync } from "node:fs";
import { spawnSync } from "node:child_process";
import { createRequire } from "node:module";
import { join, resolve } from "node:path";

const base = resolve(process.argv[2]);
const { transformSync } = createRequire(join(base, "package.json"))("esbuild");
const manifest = JSON.parse(readFileSync("catalog/visuals13.json", "utf8"));
const read = file => readFileSync(file, "utf8").replaceAll("\r\n", "\n");
const plugins = Object.keys(manifest).map(name => {
    const file = join("userplugins", name, "index.tsx");
    const source = read(process.argv.includes("--source") ? file : join(base, "src", file));
    assert.equal(source, read(file));
    const { code } = transformSync(source, { loader: "tsx", format: "cjs", jsxFactory: "create" });
    return `plugins.${name} = (() => { const module = {exports:{}}; ${code}\nif (module.exports.waveform) state.waveform = module.exports.waveform; return module.exports.default; })();`;
});


function helper(name) {
    const file = join("userplugins", name + ".ts");
    const text = read(process.argv.includes("--source") ? file : join(base, "src", file));
    assert.equal(text, read(file));
    return transformSync(text, { loader: "ts", format: "cjs" }).code;
}

async function exercise(plugins, state, upload, convert) {
    const check = (v, why) => { if (!v) throw Error(why); };
    const call = (p, index = 0) => Object.values(p.toolboxActions)[index]();
    const runKey = (key, extra = {}) => document.dispatchEvent(new KeyboardEvent("keydown",{key,...extra}));
    const { AskMeToMute, EnhancedScreenshare, MicPro, WaveForge, Reclip, ClipUpload, InstantScreenshare } = plugins;
    call(MicPro);
    await call(Reclip);
    check(!state.echo && !state.suppress && !document.querySelector("aside"), "disabled controls cannot capture or alter calls");
    document.body.innerHTML = '<div id="app-mount"><div class="tile_abc"><video></video></div></div>';
    for (const [name, plugin] of Object.entries(plugins)) {
        check(name === plugin.name && !plugin.required && !plugin.enabledByDefault && !plugin.commands, name);
        plugin.start?.();
    }
    const cleanup = plugins.JunkCleanup;
    check(cleanup.patches.length === 4 && cleanup.patches[0].replacement.every(p=>p.predicate()),"default cleanup switches");
    check(!cleanup.patches[2].predicate() && !cleanup.patches[3].predicate(),"optional cleanup switches");
    cleanup.settings.store.console = true;
    check(cleanup.patches[2].predicate(),"console switch");
    const tools = [];
    plugins.VoiceChatUtilities.contextMenus["channel-context"](tools, {channel:{id:"elsewhere"}});
    check(!tools.length, "caller controls restricted to current room");
    plugins.VoiceChatUtilities.contextMenus["channel-context"](tools, {channel:{id:"room"}});
    check(tools.length === 1, "caller menu available");
    runKey("F7", {ctrlKey:true});
    check(!document.querySelector("dialog"), "ignore modified keys");
    runKey("F7");
    check(document.querySelector("dialog")?.open, "overlay opens");
    runKey("F7");
    check(!document.querySelector("dialog"), "overlay closes");
    check(getComputedStyle(document.querySelector("video")).filter.includes("saturate"), "call video adjustment");
    const voice = {userId:"me",channelId:"room",guildId:"g",mute:true};
    AskMeToMute.flux.VOICE_STATE_UPDATES({voiceStates:[voice]});
    AskMeToMute.flux.VOICE_STATE_UPDATES({voiceStates:[voice]});
    check(state.selfMute === 1, "self mute once per server mute");
    call(MicPro);
    check(state.echo === true && state.suppress === true, "desktop mic adjustment");
    call(MicPro, 1);
    check(!state.echo && !state.suppress, "microphone restoration");
    runKey("w", {ctrlKey:true,altKey:true});
    check(state.opened === 1, "picker opens without automatic share");
    state.permitted = false;
    call(InstantScreenshare);
    check(state.opened === 1, "sharing permission enforced");
    state.permitted = true;
    const items = [];
    EnhancedScreenshare.contextMenus["stream-settings"](items);
    check(!items.length, "no source selection outside a stream");
    state.sharing = true;
    EnhancedScreenshare.contextMenus["stream-settings"](items);
    items[0].children[0][0].action();
    check(state.route[0] === 87, "selected application routing");
    state.sharing = false;
    EnhancedScreenshare.flux.STREAM_DELETE();
    check(state.route.length === 0, "source routing reset");
    const attach = [];
    for (const p of [WaveForge, ClipUpload]) p.contextMenus["channel-attach"](attach, {channel:{id:"chat"}});
    check(attach.length === 2, "both menu actions");
    state.permitted = false;
    check(!upload.allowed("chat",true), "voice permissions");
    state.permitted = true;
    const signal = new AbortController().signal;
    const file = new File(["test"], "clip.mp4", {type:"video/mp4"});
    const stopped = new AbortController();
    stopped.abort();
    await upload.publish("chat","me",file,{title:"X",spoiler:false},stopped.signal).then(() => { throw Error("cancelled"); }, () => {});
    await upload.publish("chat","other",file,{title:"X",spoiler:false},signal).then(() => { throw Error("wrong account"); }, () => {});
    check(!state.put, "cancelled and cross-account requests blocked");
    state.bad = true;
    await upload.publish("chat","me",file,{title:"X",spoiler:true},signal).then(() => { throw Error("unsafe host"); }, () => {});
    check(!state.put, "upload hostname restricted");
    state.bad = false;
    await upload.publish("chat","me",file,{title:"Demo",spoiler:true},signal);
    check(state.sent.attachments[0].is_clip && state.sent.attachments[0].is_spoiler, "clip payload");
    state.sent = null;
    state.switchChat = true;
    await upload.publish("chat","me",file,{title:"X",spoiler:true},signal).then(() => { throw Error("wrong channel"); }, () => {});
    check(!state.sent, "channel switch cancels sending");
    state.switchChat = false;
    state.chat = "chat";
    const samples = new Float32Array(48000).fill(0.125);
    const waveform = state.waveform(samples,"Audio",[]);
    check(waveform.length === 128 && waveform.every(v=>v === 64), "waveform RMS");
    check(state.waveform(samples,"Draw",Array(16).fill(123)).every(v=>v === 123), "drawn bars");
    const opus = await convert.encodeOggOpus(samples,48000);
    check((await opus.slice(0,4).text()) === "OggS", "real WebCodecs Ogg encoding");
    const decoded = await new OfflineAudioContext(1,1,48000).decodeAudioData(await opus.arrayBuffer());
    check(Math.abs(decoded.duration-1) < 0.1, "Opus duration round trip");
    await upload.publish("chat","me",new File([opus],"voice-message.ogg"),{duration:1,waveform:btoa(String.fromCharCode(...waveform))},signal);
    check(state.sent.flags === 8192 && state.sent.attachments[0].duration_secs === 1, "voice payload");
    await call(Reclip);
    check(document.querySelector("aside"), "visible replay controls");
    call(Reclip,1);
    check(state.saved === 1, "save replay");
    await call(Reclip);
    check(state.stopped === 1 && !document.querySelector("aside"), "stop capture");
    state.delay = true;
    const late = call(Reclip);
    for (const plugin of Object.values(plugins)) plugin.stop?.();
    state.resolve();
    await late;
    check(state.stopped === 2, "late capture discarded");
    runKey("F7");
    check(!document.querySelector("dialog,style,aside"), "teardown");
}

const program = `async () => {
    const plugins = {};
    const create = (component, props, ...children) => ({ component, ...props, children });
    const state = { opened:0, selfMute:0, sharing:false, permitted:true, chat:"chat", saved:0, stopped:0 };
    const connection = {context:"default", setEchoCancellation:v=>state.echo=v,
        setNoiseCancellation(){}, setNoiseSuppression:v=>state.suppress=v};
    const host = {
        Menu:{MenuItem:"menu", MenuCheckboxItem:"checkbox"}, closeModal(){}, openModal(){state.opened++;}, showToast(){},
        ChannelStore:{getChannel:id=>({id,guild_id:"g",type:2})},
        MediaEngineStore:{isSelfMute:()=>false,isSelfDeaf:()=>false, getEchoCancellation:()=>false,
            getNoiseSuppression:()=>false,getNoiseCancellation:()=>false,
            getMediaEngine:()=>({connections:[connection],setSoundshareSources:pids=>state.route=pids})},
        PermissionsBits:{}, PermissionStore:{can:()=>state.permitted},
        SelectedChannelStore:{getVoiceChannelId:()=>"room",getChannelId:()=>state.chat},
        UserStore:{getCurrentUser:()=>({id:"me"})},
        ApplicationStreamingStore:{getCurrentUserActiveStream:()=>state.sharing},
        Constants:{Endpoints:{MESSAGES:()=>"send"}},SnowflakeUtils:{fromTimestamp:()=>"1"},
        RestAPI:{post:async ({url,body})=>{
            if(url==="send") {state.sent=body;return {ok:true};}
            return {body:{attachments:[{upload_filename:"stored",upload_url:state.bad?"https://example.invalid":"https://discord-attachments-uploads-prd.storage.googleapis.com/fixture"}]}};
        }}
    };
    window.fetch=async (url,options)=>{
        if(options.method!=="PUT"||options.credentials!=="omit"||options.redirect!=="error") throw Error("upload restrictions");
        state.put=true;
        if(state.switchChat) state.chat="other";
        return {ok:true};
    };
    Object.defineProperty(navigator,"mediaDevices",{value:{getDisplayMedia:async()=>{
        if(state.delay) await new Promise(resolve=>state.resolve=resolve);
        return {getTracks:()=>[{stop(){state.stopped++;}}],getAudioTracks:()=>[],getVideoTracks:()=>[{}]};
    }}});
    window.MediaRecorder = class {
        start(){this.state="recording";}
        stop(){this.state="inactive";this.ondataavailable({data:new Blob(["x"])});this.onstop();}
    };
    function require(id) {
        if(id.endsWith("/upload")) return upload;
        if(id==="./convert") return convert;
        if(id==="./ogg") return ogg;
        if(id==="@utils/types") return {__esModule:true,default:p=>p,OptionType:{}};
        if(id==="@api/Settings") return {definePluginSettings:opts=>({store:Object.fromEntries(Object.entries(opts)
            .map(([k,v])=>[k,v.default??v.options?.find(o=>o.default)?.value]))})};
        if(id==="@webpack/common") return host;
        if(id==="@webpack") return {findByPropsLazy:()=>({toggleSelfMute:()=>state.selfMute++}),
            findByCodeLazy:()=>()=>{},findStoreLazy:()=>({getVisibleRunningGames:()=>[{pid:87,name:"Game"}]})};
        if(id==="@api/UserSettings") return {getUserSettingLazy:()=>null};
        if(id==="@api/PluginManager") return {isPluginEnabled:()=>false};
        if(id==="@utils/web") return {saveFile:()=>state.saved++};
        if(["@components/Button","@utils/discord"].includes(id)) return {};
        throw new Error(id);
    }
    const upload = (() => { const module = {exports:{}}; ${helper("ClipUpload/upload")}\nreturn module.exports; })();
    const ogg = (() => { const module = {exports:{}}; ${helper("WaveForge/ogg")}\nreturn module.exports; })();
    const convert = (() => { const module = {exports:{}}; ${helper("WaveForge/convert")}\nreturn module.exports; })();
    ${plugins.join("\n")}
    await (${exercise})(plugins,state,upload,convert);
}`;
const result = spawnSync("python", ["-X", "utf8", "-c", `
import sys
from playwright.sync_api import sync_playwright
with sync_playwright() as pw:
    browser = pw.chromium.launch(channel="chromium", headless=True)
    page = browser.new_page(offline=True)
    page.route("https://test.invalid/", lambda route: route.fulfill(status=200,content_type="text/html",body="<html></html>"))
    page.goto("https://test.invalid/")
    page.evaluate(sys.stdin.read())
    browser.close()
`], { input: program, encoding: "utf8" });
if (result.error) throw result.error;
assert.equal(result.status, 0, result.stderr);
console.log("visuals13 lifecycle and behavior passed in offline Chromium.");
