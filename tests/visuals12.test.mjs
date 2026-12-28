import { strict as assert } from "node:assert";
import { readFileSync } from "node:fs";
import { spawnSync } from "node:child_process";
import { createRequire } from "node:module";
import { join, resolve } from "node:path";

const base = resolve(process.argv[2]);
const { transformSync } = createRequire(join(base, "package.json"))("esbuild");
const manifest = JSON.parse(readFileSync("catalog/visuals12.json", "utf8"));
const read = file => readFileSync(file, "utf8").replaceAll("\r\n", "\n");
const plugins = Object.keys(manifest).map(name => {
    const file = join("userplugins", name, "index.tsx");
    const source = read(process.argv.includes("--source") ? file : join(base, "src", file));
    assert.equal(source, read(file));
    const { code } = transformSync(source, { loader: "tsx", format: "cjs", jsxFactory: "create" });
    return `plugins.${name} = (() => { const module = {exports:{}}; ${code}\nreturn module.exports.default; })();`;
});


function helper(name) {
    const file = join("userplugins", name + ".ts");
    const text = read(process.argv.includes("--source") ? file : join(base, "src", file));
    assert.equal(text, read(file));
    return transformSync(text, { loader: "ts", format: "cjs" }).code;
}
async function exercise(plugins, state) {
    const check = (v, why) => { if (!v) throw Error(why); };
    const call = p => Object.values(p.toolboxActions)[0]();
    const intervals = new Map(), original = window.setInterval;
    window.setInterval = (fn, delay) => {
        const id = original(fn, delay);
        intervals.set(id, { fn, delay });
        return id;
    };
    const close = window.clearInterval;
    window.clearInterval = id => { intervals.delete(id); close(id); };
    const ring = state.actions.ring, connect = AudioNode.prototype.connect;
    const remote = RTCPeerConnection.prototype.setRemoteDescription;
    const mic = navigator.mediaDevices.getUserMedia, display = navigator.mediaDevices.getDisplayMedia;
    document.body.innerHTML = '<div id="app-mount"><img class="emoji" alt="🍏"><img class="emoji" alt=":custom:"></div>';
    for (const [name, plugin] of Object.entries(plugins)) {
        check(name === plugin.name && !plugin.required && !plugin.enabledByDefault && !plugin.commands, name);
        plugin.start?.();
    }
    const { ScreenFreeze, KittyPet, VoiceFakeDetector, ForceRoleColor, HyprTiles, Equissant, VoiceDictation, EnhancedRandomVoice } = plugins;
    const emojis = document.querySelectorAll("img");
    check(emojis[0].style.content.includes("data:image") && !emojis[1].style.content, "Unicode emoji handling");
    const pet = document.querySelector('button[aria-label^="Pet "]');
    pet.click();
    check(KittyPet.settings.store.points[KittyPet.settings.store.pet] === 1, "pet progress");
    Equissant.settings.store.count = 1;
    Equissant.settings.store.sound = false;
    document.body.click();
    check(document.body.textContent.includes("🥐"), "click counter");
    const before = {};
    check(ForceRoleColor.getColorsForMessages({author:{id:"other"}},before) === before, "only own name");
    check(ForceRoleColor.getColorsForMessages({author:{id:"me"}},before).colorString === "#95baff", "own name");
    state.actions.ring("group");
    state.actions.ring("dm");
    check(state.rings === 1, "silent group only");
    const items = [];
    HyprTiles.contextMenus["channel-context"](items, {channel:{type:0,id:"chat"}});
    items[0].action();
    check(HyprTiles.settings.store.boards["me-0"][0] === "chat", "account-specific tile");
    items[0].action();
    check(!HyprTiles.settings.store.boards["me-0"].length, "unpin");
    VoiceFakeDetector.flux.SPEAKING({ userId:"bob", speakingFlags:1 });
    check(state.toasts.length === 1, "mute mismatch");
    const preview = plugins.CustomStream;
    const slides = ["data:image/jpeg;base64,QQ==", "data:image/jpeg;base64,Qg=="];
    preview.settings.store.slides = { work:slides };
    check(preview.getCustomThumbnail("previous") === "previous", "public previews require opt-in");
    preview.settings.store.enabledForPreview = true;
    preview.settings.store.mode = "cycle";
    check(preview.getCustomThumbnail("previous") === slides[0] && preview.getCustomThumbnail("previous") === slides[1], "slide rotation");
    const random = Math.random;
    Math.random = () => 0;
    try { call(EnhancedRandomVoice); call(EnhancedRandomVoice); } finally { Math.random = random; }
    check(new Set(state.moves).size === 2, "room cycle");
    call(VoiceDictation);
    state.speech.onresult({ results:[{isFinal:true,0:{transcript:"draft"}}] });
    check(state.text === "draft ", "dictation draft");
    await navigator.mediaDevices.getDisplayMedia();
    await navigator.mediaDevices.getUserMedia({ audio: true });
    check(state.screen.constraints.height.max === 720 && state.input.constraints.echoCancellation, "capture settings");
    call(ScreenFreeze);
    check(!state.screen.enabled, "pause");
    call(ScreenFreeze);
    check(state.screen.enabled, "resume");
    call(ScreenFreeze);
    const ctx = new AudioContext();
    const old = ctx.destination.channelCount;
    ctx.createGain().connect(ctx.destination);
    check(ctx.destination.channelCount === 1, "mono mixdown");
    const sdp = "m=audio 9 RTP/AVP 111\r\na=rtpmap:111 opus/48000/2\r\na=fmtp:111 minptime=10;stereo=0\r\nm=video 9 RTP/AVP 96\r\n";
    await RTCPeerConnection.prototype.setRemoteDescription.call({}, {type:"offer",sdp});
    check(state.sdp.includes("stereo=1") && !state.sdp.includes("stereo=0"), "Opus stereo request");
    for (const p of Object.values(plugins)) p.stop?.();
    await Promise.resolve();
    check(state.screen.enabled && !Object.keys(state.screen.constraints).length && !Object.keys(state.input.constraints).length, "restore capture");
    check(state.actions.ring === ring && connect === AudioNode.prototype.connect && ctx.destination.channelCount === old, "restore audio");
    check(RTCPeerConnection.prototype.setRemoteDescription === remote, "restore RTC");
    check(navigator.mediaDevices.getUserMedia === mic && navigator.mediaDevices.getDisplayMedia === display, "restore hooks");
    check(!emojis[0].style.content && !document.querySelector("style,button,span"), "restore DOM");
    check(intervals.size === 0, "capture, audio and pet timers removed");
    const guard = plugins.MicSpamGuard;
    guard.start();
    state.participants = [{ user: { id: "alice" }, speaking:true, voiceDb:0 }];
    const tick = [...intervals.values()][0].fn;
    tick();
    check(state.volume < 80 && state.volume > 0, "balance a loud voice");
    tick(); tick(); tick();
    check(state.volume === 0, "silence prolonged overload");
    guard.stop();
    check(state.volume === 80 && !intervals.size, "restore original voice volume");
    guard.start();
    [...intervals.values()][0].fn();
    state.volume = 46;
    guard.stop();
    check(state.volume === 46, "preserve manual adjustments");
    window.setInterval = original;
    window.clearInterval = close;
    await ctx.close();
}
const program = `async () => {
    const plugins = {};
    const create = (component, props, ...children) => ({ component, ...props, children });
    const track = () => Object.assign(new EventTarget(), {
        enabled: true, readyState: "live", constraints:{},
        getSettings:()=>({height:1080,frameRate:30}),
        getConstraints(){return structuredClone(this.constraints);},
        async applyConstraints(value){this.constraints = value;}
    });
    const state = {
        screen:track(), input:track(), volume:80, participants:[], rings:0, moves:[], toasts:[],
        actions:{setLocalVolume:(_,v)=>state.volume=v, ring(){state.rings++;}, selectVoiceChannel:id=>state.moves.push(id)}
    };
    RTCPeerConnection.prototype.setRemoteDescription = async desc => { state.sdp = desc.sdp; };
    Object.defineProperty(navigator,"mediaDevices",{value:{
        getDisplayMedia:async()=>({getVideoTracks:()=>[state.screen]}),
        getUserMedia:async()=>({getAudioTracks:()=>[state.input]})
    }});
    window.SpeechRecognition = class { processLocally = false; start(){state.speech=this;} abort(){} };
    const room = id => ({id,type:id==="group"?3:id==="dm"?1:2,guild_id:"g",isNSFW:()=>false});
    const host = {
        Menu:{MenuItem:"menu", MenuCheckboxItem:"checkbox"}, closeModal(){}, showToast(v){state.toasts.push(v);},
        ChannelStore:{getChannel:room,getMutableGuildChannelsForGuild:()=>[room("a"),room("b")]},
        GuildStore:{getGuild:()=>({name:"Home"})},
        VoiceStateStore:{getVoiceStatesForChannel:()=>[{userId:"alice"}],getVoiceStateForUser:()=>({channelId:"room",selfMute:true})},
        MediaEngineStore:{getLocalVolume:()=>state.volume}, ChannelRTCStore:{getParticipants:()=>state.participants},
        PermissionsBits:{}, PermissionStore:{can:()=>true},
        SelectedChannelStore:{getVoiceChannelId:()=>"room",getChannelId:()=>"chat"},
        UserStore:{getCurrentUser:()=>({id:"me"}),getUser:id=>({username:id})},
        ComponentDispatch:{dispatchToLastSubscribed:(_,v)=>state.text=v.rawText},
        RelationshipStore:{isFriend:()=>false,isBlocked:()=>false}
    };
    function require(id) {
        if(id.endsWith("/tracks")) return tracks;
        if(id.endsWith("/outputs")) return outputs;
        if(id==="@utils/types") return {__esModule:true,default:p=>p,OptionType:{}};
        if(id==="@api/Settings") return {definePluginSettings:opts=>({store:Object.fromEntries(Object.entries(opts)
            .map(([k,v])=>[k,v.default??v.options?.find(o=>o.default)?.value]))})};
        if(id==="@webpack/common") return host;
        if(id==="@webpack") return {findByPropsLazy:()=>state.actions};
        if(id==="@api/PluginManager") return {isPluginEnabled:()=>false};
        if(["@api/Notifications","@components/Button","@components/ErrorBoundary","@utils/discord","@utils/web"].includes(id)) return {};
        throw new Error(id);
    }
    const tracks = (() => { const module = {exports:{}}; ${helper("ScreenFreeze/tracks")}\nreturn module.exports; })();
    const outputs = (() => { const module = {exports:{}}; ${helper("AudioLimiter/outputs")}\nreturn module.exports; })();
    ${plugins.join("\n")}
    await (${exercise})(plugins,state);
}`;
const result = spawnSync("python", ["-X", "utf8", "-c", `
import sys
from playwright.sync_api import sync_playwright
with sync_playwright() as pw:
    browser = pw.chromium.launch(channel="chromium", headless=True)
    page = browser.new_page(offline=True)
    page.evaluate(sys.stdin.read())
    browser.close()
`], { input: program, encoding: "utf8" });
if (result.error) throw result.error;
assert.equal(result.status, 0, result.stderr);
console.log("visuals12 lifecycle and behavior passed in offline Chromium.");
