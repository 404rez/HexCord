import { strict as assert } from "node:assert";
import { readFileSync } from "node:fs";
import { spawnSync } from "node:child_process";
import { createRequire } from "node:module";
import { join, resolve } from "node:path";

const base = resolve(process.argv[2]);
const { transformSync } = createRequire(join(base, "package.json"))("esbuild");
const manifest = JSON.parse(readFileSync("catalog/visuals10.json", "utf8"));
const read = file => readFileSync(file, "utf8").replaceAll("\r\n", "\n");
const plugins = Object.keys(manifest).map(name => {
    const file = join("userplugins", name, "index.tsx");
    const source = read(process.argv.includes("--source") ? file : join(base, "src", file));
    assert.equal(source, read(file));
    const { code } = transformSync(source, { loader: "tsx", format: "cjs", jsxFactory: "create" });
    return `plugins.${name} = (() => { const module = {exports:{}}; ${code}\nreturn module.exports.default; })();`;
});

async function exercise(plugins, state) {
    const check = (ok, label) => { if (!ok) throw new Error(label); };
    const q = s => document.querySelector(s);
    document.body.innerHTML = '<header><button aria-label="Help">Help</button></header><div class="winButtons_abc"><button class="winButton_abc"></button></div><div id="chat-messages-1"><img class="avatar_abc" src="/avatars/42/a"><h3><span class="username_abc">Name</span></h3></div>';
    for (const [name, plugin] of Object.entries(plugins)) {
        check(name === plugin.name && !plugin.required && !plugin.enabledByDefault && !plugin.commands, name);
        plugin.start?.();
        plugin.stop?.();
        plugin.start?.();
    }
    const { ScreenShareAlert, AutoDisconnect, VoiceChannelLog, WaitForSlot, AutoMute, RandomVoice,
        CustomUserColors, AltKrispSwitch, WhosWatching, VCPanelSettings } = plugins;
    check(document.documentElement.classList.contains("kc-motion"), "motion active");
    check(getComputedStyle(q("header button")).display === "none", "toolbar rule");
    check(getComputedStyle(q(".winButton_abc"), "::before").backgroundColor === "rgb(255, 96, 92)", "control");
    document.dispatchEvent(new PointerEvent("pointermove", {clientX:45,clientY:100}));
    check(q("span[aria-hidden]").style.transform.includes("60px"), "cursor");
    const menu = [];
    CustomUserColors.contextMenus["user-context"](menu, { user: { id: "42" } });
    menu[0].children[0][1].action();
    check(getComputedStyle(q("h3 span")).color === "rgb(82, 203, 172)", "mint highlight");
    check(AltKrispSwitch.shouldCancelSuppression([false, {section:"Noise Cancellation Popout"}]), "suppression off");
    check(!AltKrispSwitch.shouldCancelSuppression([true, {section:"Noise Cancellation Popout"}]), "krisp on");
    for (const [p, text] of [[AltKrispSwitch, '}),aa.b.dispatch({type:"AUDIO_SET_NOISE_SUPPRESSION",'],
        [WhosWatching, '"div",{stream:a,canGoLive:b}'], [VCPanelSettings, "this.renderVoiceStates(),a"]]) {
        const rule = p.patches[0].replacement;
        const re = new RegExp(rule.match.source.replaceAll("\\i", "[a-zA-Z_$][a-zA-Z_$0-9]*"));
        check(text.replace(re, rule.replace).includes("$self."), p.name + " patch");
    }

    state.members.room.alex.selfStream = true;
    const event = { voiceStates:[state.members.room.alex] };
    ScreenShareAlert.flux.VOICE_STATE_UPDATES(event);
    ScreenShareAlert.flux.VOICE_STATE_UPDATES(event);
    check(state.alerts.length === 1 && state.alerts[0].noPersist, "screen alert");
    const wait = [];
    WaitForSlot.contextMenus["channel-context"](wait, { channel:state.channels.next });
    wait[0].action();
    delete state.members.next.kim;
    WaitForSlot.flux.VOICE_STATE_UPDATES();
    await Promise.resolve();
    check(state.alerts.at(-1).title === "Voice slot available" && !state.joins.length, "wait notification");
    WaitForSlot.stop();
    state.alerts.at(-1).onClick();
    check(!state.joins.length, "cancel pending join");
    const random = [];
    RandomVoice.contextMenus["guild-context"](random, { guild:{id:"g"} });
    random[0].action();
    check(state.joins.at(-1) === "next", "random voice");
    const exit = [];
    AutoDisconnect.contextMenus["user-context"](exit, {user:{id:"guest"}});
    exit[0].action();
    AutoMute.settings.store.strangers = true;
    const guest = { userId:"guest", channelId:"room" };
    state.members.room.guest = guest;
    const joined = {voiceStates:[guest]};
    AutoDisconnect.flux.VOICE_STATE_UPDATES(joined);
    AutoMute.flux.VOICE_STATE_UPDATES(joined);
    VoiceChannelLog.flux.VOICE_STATE_UPDATES(joined);
    await Promise.resolve();
    check(state.joins.at(-1) === null && state.muted, "local call controls");
    for (const plugin of Object.values(plugins)) plugin.stop?.();
    check(!q("style,span[aria-hidden]") && !document.documentElement.classList.contains("kc-motion"), "cleanup");
    check(getComputedStyle(q("header button")).display !== "none", "toolbar restored");
}
const program = `async () => {
    const plugins = {};
    const sessionStorage = { getItem:()=>null,removeItem(){},setItem(){} };
    const create = (component, props, ...children) => ({ component, ...props, children });
    const state = {
        channels: { room:{id:"room",guild_id:"g",type:2,isNSFW:()=>false},
            next:{id:"next",name:"Next",guild_id:"g",type:2,userLimit:2,isNSFW:()=>false} },
        members: {room:{ alex:{userId:"alex",channelId:"room"} },next:{kim:{userId:"kim"},sam:{userId:"sam"}}},
        alerts:[],joins:[],muted:false
    };
    const host = {
        Menu:{MenuItem:"menu", MenuCheckboxItem:"checkbox"}, closeModal(){}, showToast(){},
        ChannelStore:{getChannel:id=>state.channels[id],getMutableGuildChannelsForGuild:()=>state.channels},
        GuildStore:{getGuild:()=>({})},
        VoiceStateStore:{getVoiceStatesForChannel:id=>state.members[id],getVoiceStateForUser:id=>state.members.room[id]},
        MediaEngineStore:{isSelfMute:()=>state.muted},
        PermissionsBits:{}, PermissionStore:{can:()=>true},
        SelectedChannelStore:{getVoiceChannelId:()=>"room"},
        UserStore:{getCurrentUser:()=>({id:"me"}),getUser:id=>({username:id})},
        RelationshipStore:{isFriend:()=>false,isBlockedOrIgnored:()=>false}
    };
    function require(id) {
        if(id==="@utils/types") return {__esModule:true,default:p=>p,OptionType:{}};
        if(id==="@api/Settings") return {definePluginSettings:opts=>({store:Object.fromEntries(Object.entries(opts)
            .map(([k,v])=>[k,v.default??v.options?.find(o=>o.default)?.value]))})};
        if(id==="@webpack/common") return host;
        if(id==="@webpack") return {findByPropsLazy:()=>({selectVoiceChannel:id=>state.joins.push(id),toggleSelfMute:()=>state.muted=!state.muted})};
        if(id==="@api/Notifications") return {showNotification:n=>state.alerts.push(n)};
        if(["@components/Button","@components/ErrorBoundary","@utils/discord"].includes(id)) return {};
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
console.log("visuals10 lifecycle and behavior passed in offline Chromium.");
