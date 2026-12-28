import { strict as assert } from "node:assert";
import { readFileSync } from "node:fs";
import { spawnSync } from "node:child_process";
import { createRequire } from "node:module";
import { join, resolve } from "node:path";

const base = resolve(process.argv[2]);
const { transformSync } = createRequire(join(base, "package.json"))("esbuild");
const manifest = JSON.parse(readFileSync("catalog/media.json", "utf8"));
const read = file => readFileSync(file, "utf8").replaceAll("\r\n", "\n");
const plugins = Object.keys(manifest).map(name => {
    const file = join("userplugins", name, name === "WPMTracker" ? "index.tsx" : "index.ts");
    const source = read(process.argv.includes("--source") ? file : join(base, "src", file));
    assert.equal(source, read(file));
    const { code } = transformSync(source, { loader: "tsx", format: "cjs", jsxFactory: "create" });
    return `plugins.${name} = (() => { const module = {exports:{}}; ${code}\nreturn module.exports.default; })();`;
});

async function exercise({ MuteAlert, UniversalVolume, WPMTracker }, state) {
    function check(ok, label) { if (!ok) throw new Error(label); }
    for (const [name, plugin] of Object.entries({ MuteAlert, UniversalVolume, WPMTracker })) {
        check(name === plugin.name && !plugin.required && !plugin.enabledByDefault && !plugin.patches && !plugin.commands, name);
        plugin.start();
        plugin.stop();
    }
    const tick = async () => { UniversalVolume.flux.VOICE_STATE_UPDATES(); await Promise.resolve(); };
    UniversalVolume.start();
    await tick();
    check(state.levels.me === 40 && state.levels.a === 100, "level other caller only");
    state.members.b = {};
    await tick();
    check(state.levels.b === 100, "new participant");
    UniversalVolume.settings.store.target = 50;
    UniversalVolume.settings.options.target.onChange();
    await tick();
    check(state.levels.b === 50 && state.levels.a === 50, "setting changed");
    delete state.members.b;
    await tick();
    check(state.levels.b === 80, "restore departed participant");
    UniversalVolume.stop();
    check(state.levels.a === 30, "restore on stop");
    UniversalVolume.start();
    await tick();
    state.levels.a = 70;
    await tick();
    UniversalVolume.stop();
    check(state.levels.a === 70, "respect manual change");

    MuteAlert.start();
    state.muted = true;
    state.listener();
    state.listener();
    check(state.toasts.length === 1, "one reminder per speech event");
    state.muted = false;
    state.listener();
    state.muted = true;
    state.listener();
    check(state.toasts.length === 1, "reminder cooldown");
    MuteAlert.stop();
    check(!state.listener, "media listener detached");

    document.body.innerHTML = '<div class="channelTextArea_x"><div data-slate-editor="true" contenteditable="true">abcdef</div></div>';
    const editor = document.querySelector("[contenteditable]");
    const type = (inputType = "insertText") => {
        editor.dispatchEvent(new InputEvent("input", { inputType, data: "x", bubbles: true }));
        state.now += 200;
    };
    WPMTracker.start();
    type("insertFromPaste");
    for (let i = 0; i < 6; i++) type();
    check(document.querySelector("span")?.textContent === "60 WPM", "typing speed");
    editor.dispatchEvent(new KeyboardEvent("keydown", { key: "Enter", bubbles: true }));
    const message = { id: "1", channel_id: "main", author: { id: "me" }, content: "abcdef" };
    WPMTracker.flux.MESSAGE_CREATE({ message });
    const children = [];
    WPMTracker.contextMenus.message(children, { message });
    check(children[0]?.label.includes("60 WPM"), "own message context menu");
    WPMTracker.flux.LOGOUT();
    WPMTracker.contextMenus.message(children, { message });
    check(children.length === 1, "logout clears estimates");
    WPMTracker.stop();
    for (let i = 0; i < 6; i++) type();
    check(!document.querySelector("span"), "input detached");
}

const program = `async () => {
    const plugins = {};
    const state = { levels: {me:40,a:30,b:80}, members:{me:{},a:{}}, toasts:[], now:1000 };
    const IS_WEB = false, performance = {now:()=>state.now}, create = (_, props) => props;
    function require(id) {
        if (id === "@utils/types") return { __esModule: true, default: p => p, OptionType: {} };
        if (id === "@api/Settings") return {
            definePluginSettings: options => ({
                options, store: Object.fromEntries(Object.entries(options).map(([k, v]) => [k, v.default]))
            })
        };
        if (id === "@webpack") return { findByPropsLazy:()=>({setLocalVolume:(k,v)=>state.levels[k]=v}) };
        if (id === "@webpack/common") return {
            MediaEngineStore: {
                addChangeListener:fn=>state.listener=fn,
                removeChangeListener:fn=>{if(state.listener===fn)state.listener=null;},
                getSpeakingWhileMuted:()=>state.muted, isSelfDeaf:()=>false, getLocalVolume:k=>state.levels[k]
            },
            UserStore:{getCurrentUser:()=>({id:"me"})}, Menu:{MenuItem:"menu"},
            SelectedChannelStore:{getVoiceChannelId:()=>"voice",getChannelId:()=>"main"},
            VoiceStateStore:{getVoiceStatesForChannel:()=>state.members}, showToast:p=>state.toasts.push(p)
        };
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
console.log("Media lifecycle and behavior passed in offline Chromium.");
