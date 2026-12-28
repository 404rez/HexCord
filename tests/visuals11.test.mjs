import { strict as assert } from "node:assert";
import { readFileSync } from "node:fs";
import { spawnSync } from "node:child_process";
import { createRequire } from "node:module";
import { join, resolve } from "node:path";

const base = resolve(process.argv[2]);
const { transformSync } = createRequire(join(base, "package.json"))("esbuild");
const manifest = JSON.parse(readFileSync("catalog/visuals11.json", "utf8"));
const read = file => readFileSync(file, "utf8").replaceAll("\r\n", "\n");
const plugins = Object.keys(manifest).map(name => {
    const file = join("userplugins", name, "index.tsx");
    const source = read(process.argv.includes("--source") ? file : join(base, "src", file));
    assert.equal(source, read(file));
    const { code } = transformSync(source, { loader: "tsx", format: "cjs", jsxFactory: "create" });
    return `plugins.${name} = (() => { const module = {exports:{}}; ${code}\nreturn module.exports.default; })();`;
});

async function exercise(plugins, state) {
    const check = (condition, name) => { if (!condition) throw new Error(name); };
    const q = s => document.querySelector(s);
    document.body.innerHTML = '<div class="nowPlayingColumn_abc"></div><div class="panels_abc"><div class="buttons_abc"><button></button></div></div><div class="chat_abc"><div class="toolbar_abc"></div></div><div data-fullscreen><div class="bar_abc"><div class="trailing_abc"></div></div></div>';
    let patches = 0;
    for (const [name, plugin] of Object.entries(plugins)) {
        check(name === plugin.name && !plugin.required && !plugin.enabledByDefault && !plugin.commands, name);
        plugin.start?.();
        plugin.stop?.();
        plugin.start?.();
        for (const patch of plugin.patches ?? []) {
            const rule = patch.replacement;
            check(patch.find && rule?.match && rule.replace, name + " patch");
            patches++;
        }
    }
    check(patches === 9, "patch count");
    await new Promise(requestAnimationFrame);
    check(q("#vc-themecreator-vars")?.textContent.includes("--brand-"), "generated palette");
    check(getComputedStyle(q(".nowPlayingColumn_abc")).display === "none", "lightcord");
    check(getComputedStyle(q(".panels_abc button")).height === "32px", "panel dimensions");
    check(q(".trailing_abc").textContent.includes("#chat"), "breadcrumb");
    check(q(".toolbar_abc").textContent.includes("→"), "history");
    check(q("aside").textContent.includes("Mute"), "call controls");
    const { CustomSounds, WhitelistedEmojis, StreamingCodecDisabler, SoloAudio, GlobalVoiceMute, FollowVoiceUser, ScreenRecorder } = plugins;
    CustomSounds.settings.store.clips.mute = "https://example.invalid/x";
    check(!CustomSounds.findOverride("mute"), "remote audio refused");
    CustomSounds.settings.store.clips.mute = "data:audio/ogg;base64,QQ==";
    check(!!CustomSounds.findOverride("mute"), "local override");
    WhitelistedEmojis.settings.store.list = "party";
    const results = WhitelistedEmojis.filterEmojis([{ name:"party" }, { name:"car" }, { uniqueName:"default" }]);
    check(results.length === 2 && results[0].name === "party", "emoji allowlist");
    StreamingCodecDisabler.settings.store.disableAv1Codec = true;
    const codecs = [{name:"AV1", encode:true},{name:"VP8", encode:true}];
    const changed = StreamingCodecDisabler.filterCodecs(codecs);
    check(codecs[0].encode && !changed[0].encode && changed[1].encode, "immutable codec filtering");
    check(StreamingCodecDisabler.filterCodecs(codecs.slice(0, 1))[0].encode, "codec fallback");

    const user = plugin => {
        const items = [];
        plugin.contextMenus["user-context"](items, {user:{id:"alice"}});
        items[0].action();
    };
    user(SoloAudio);
    check(state.volumes.bob === 8 && state.volumes.alice === 90, "solo");
    SoloAudio.stop();
    check(state.volumes.bob === 80, "solo restored");
    Object.values(GlobalVoiceMute.toolboxActions)[0]();
    check(state.muted.has("bob") && !state.muted.has("alice"), "friend filter");
    GlobalVoiceMute.stop();
    check(!state.muted.size, "mute cleanup");
    user(FollowVoiceUser);
    state.members.alice.channelId = "target";
    FollowVoiceUser.flux.VOICE_STATE_UPDATES();
    await Promise.resolve();
    check(state.moves.join(",") === "target", "friend movement");

    let stopped = 0, release;
    Object.defineProperty(navigator, "mediaDevices", { value:{
        getDisplayMedia: () => new Promise(resolve => { release = resolve; })
    }});
    const pending = Object.values(ScreenRecorder.toolboxActions)[0]();
    ScreenRecorder.stop();
    release({getTracks:()=>[{stop(){stopped++;}}]});
    await pending;
    check(stopped === 1, "late permission cleanup");
    for (const plugin of Object.values(plugins)) plugin.stop?.();
    check(!q("style,aside,.toolbar_abc button,.trailing_abc span"), "DOM cleanup");
    check(!state.listeners.size, "listeners removed");
}

const program = `async () => {
    const plugins = {};
    const create = (component, props, ...children) => ({ component, ...props, children });
    const state = {
        members:{alice:{userId:"alice",channelId:"room"},bob:{userId:"bob",channelId:"room"}},
        moves:[],volumes:{alice:90,bob:80},muted:new Set(),listeners:new Set()
    };
    const store = { addChangeListener:fn=>state.listeners.add(fn),removeChangeListener:fn=>state.listeners.delete(fn) };
    const host = {
        Menu:{MenuItem:"menu", MenuCheckboxItem:"checkbox"}, closeModal(){}, showToast(){},
        ChannelStore:{...store,getChannel:id=>({id,type:2,guild_id:"g",name:"chat",isNSFW:()=>false})},
        GuildStore:{getGuild:()=>({name:"Home"})},
        VoiceStateStore:{...store,getVoiceStatesForChannel:()=>state.members,getVoiceStateForUser:id=>state.members[id]},
        MediaEngineStore:{...store,isSelfMute:()=>false,isSelfDeaf:()=>false,
            isLocalMute:id=>state.muted.has(id),getLocalVolume:id=>state.volumes[id]},
        ChannelRTCStore:{getParticipants:()=>[]},
        StreamerModeStore:{...store,enabled:false}, ApplicationStreamingStore:{...store,getCurrentUserActiveStream:()=>null},
        PermissionsBits:{}, PermissionStore:{can:()=>true},
        SelectedChannelStore:{...store,getVoiceChannelId:()=>"room",getChannelId:()=>"chat"},
        UserStore:{getCurrentUser:()=>({id:"me"}),getUser:id=>({username:id})},
        RelationshipStore:{isFriend:id=>id==="alice",isBlockedOrIgnored:()=>false}
    };
    function require(id) {
        if(id==="@utils/types") return {__esModule:true,default:p=>p,OptionType:{}};
        if(id==="@api/Settings") return {definePluginSettings:opts=>({store:Object.fromEntries(Object.entries(opts)
            .map(([k,v])=>[k,v.default??v.options?.find(o=>o.default)?.value]))})};
        if(id==="@webpack/common") return host;
        if(id==="@webpack") return {findByPropsLazy:()=>({
            selectVoiceChannel:id=>state.moves.push(id),
            toggleLocalMute:id=>state.muted.has(id)?state.muted.delete(id):state.muted.add(id),
            setLocalVolume:(id,value)=>state.volumes[id]=value
        })};
        if(id==="@api/PluginManager") return {isPluginEnabled:()=>false};
        if(["@api/Notifications","@components/Button","@components/ErrorBoundary","@utils/discord","@utils/web"].includes(id)) return {};
        throw new Error(id);
    }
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
console.log("visuals11 lifecycle and behavior passed in offline Chromium.");
