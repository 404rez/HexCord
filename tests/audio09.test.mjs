import { strict as assert } from "node:assert";
import { readFileSync } from "node:fs";
import { spawnSync } from "node:child_process";
import { createRequire } from "node:module";
import { join, resolve } from "node:path";

const base = resolve(process.argv[2]);
const { transformSync } = createRequire(join(base, "package.json"))("esbuild");
const manifest = JSON.parse(readFileSync("catalog/audio09.json", "utf8"));
const read = file => readFileSync(file, "utf8").replaceAll("\r\n", "\n");
const plugins = Object.keys(manifest).map(name => {
    const file = join("userplugins", name, "index.tsx");
    const source = read(process.argv.includes("--source") ? file : join(base, "src", file));
    assert.equal(source, read(file));
    const { code } = transformSync(source, { loader: "tsx", format: "cjs", jsxFactory: "create" });
    return `plugins.${name} = (() => { const module = {exports:{}}; ${code}\nreturn module.exports.default; })();`;
});

async function exercise(plugins, state) {
    function check(ok, label) { if (!ok) throw new Error(label); }
    function set(p, key, value) {
        p.settings.store[key] = value;
        p.settings.options[key].onChange?.(value);
    }
    for (const [name, plugin] of Object.entries(plugins)) {
        check(name === plugin.name && !plugin.required && !plugin.enabledByDefault && !plugin.patches && !plugin.commands, name);
        await plugin.start?.();
        await plugin.stop?.();
    }
    const { KeyboardSounds, ClickToUnmute, MicLoopbackTester, FavoriteGifSearch, ZipPreview, BetterAudioPlayer } = plugins;
    const input = document.body.appendChild(document.createElement("div"));
    input.setAttribute("data-slate-editor", "true");
    const key = () => input.dispatchEvent(new KeyboardEvent("keydown", { key: "a", bubbles: true }));
    const createOscillator = AudioContext.prototype.createOscillator;
    let count = 0;
    AudioContext.prototype.createOscillator = function () {
        count++;
        return createOscillator.call(this);
    };
    KeyboardSounds.start();
    set(KeyboardSounds, "volume", 0);
    key();
    set(KeyboardSounds, "volume", 10);
    key();
    KeyboardSounds.stop();
    key();
    check(count === 1, "key click and cleanup");
    state.channel = "call";
    state.muted = true;
    const member = () => ClickToUnmute.renderMemberListDecorator({ user: { id: "1" } });
    member().props.onClick(new Event("click"));
    check(!member() && state.unmuted === "1", "unmute once");
    const [start, stop] = MicLoopbackTester.settings.options.test.component().children;
    MicLoopbackTester.start();
    start.props.onClick();
    check(!state.test, "skip active calls");
    state.channel = null;
    start.props.onClick();
    check(state.test, "start loopback");
    stop.props.onClick();
    check(!state.test, "stop loopback");
    start.props.onClick();
    MicLoopbackTester.stop();
    check(!state.test, "loopback cleanup");
    FavoriteGifSearch.start();
    const search = () => window.dispatchEvent(new KeyboardEvent("keydown", { altKey: true, shiftKey: true, code: "KeyG" }));
    search();
    const query = document.querySelector("dialog input");
    query.value = "ct";
    query.dispatchEvent(new Event("input"));
    document.querySelector("dialog div button").click();
    check(state.copied === "https://example.org/cat.gif", "fuzzy copy");
    FavoriteGifSearch.stop();
    search();
    check(!document.querySelector("dialog"), "shortcut detached");
    const url = "https://cdn.discordapp.com/attachments/1/2/file";
    const view = (p, filename, link = url) => p.renderMessageAccessory({ message: { attachments: [{ filename, size: 120, url: link }] } });
    const data = new Uint8Array(73);
    const v = new DataView(data.buffer);
    v.setUint32(0, 0x02014b50, true);
    v.setUint32(24, 42, true);
    v.setUint16(28, 5, true);
    data.set(new TextEncoder().encode("a.txt"),46);
    v.setUint32(51, 0x06054b50, true);
    v.setUint16(59,1,true);
    v.setUint16(61,1,true);
    v.setUint32(63,51,true);
    let requests = 0;
    window.fetch = async () => {
        requests++;
        return new Response(data,{ headers: { "content-length":"73" } });
    };
    ZipPreview.start();
    const output = document.createElement("pre");
    const loadZip = async link => {
        output.textContent = "";
        view(ZipPreview, "test.zip", link)[0].children[0].props.onClick({currentTarget:{nextElementSibling: output}});
        await new Promise(resolve => setTimeout(resolve, 10));
    };
    await loadZip("https://example.org/a.zip");
    check(requests === 0, "block third party");
    await loadZip(url);
    check(output.textContent.includes("a.txt · 42 bytes"), "zip names and sizes");
    data.fill(0);
    await loadZip(url);
    check(output.textContent.startsWith("Cannot"), "invalid archive");
    ZipPreview.stop();
    BetterAudioPlayer.start();
    check(!view(BetterAudioPlayer, "test.png"), "skip non-audio");
    view(BetterAudioPlayer, "song.mp3")[0].props.onClick();
    const audio = document.querySelector("dialog audio");
    check(audio?.controls && audio.crossOrigin === "anonymous" && document.querySelector("canvas"), "audio player");
    audio.onplay();
    BetterAudioPlayer.stop();
    check(!document.querySelector("dialog"), "audio cleanup");
}

const program = `async () => {
    const plugins = {};
    const create = (component, props, ...children) => ({ component, props, children });
    const state = {};
    function require(id) {
        if (id === "@utils/types") return { __esModule: true, default: p => p, OptionType: {} };
        if (id === "@api/Settings") return {
            definePluginSettings: options => ({
                options, store: Object.fromEntries(Object.entries(options).map(([k, v]) => [k, v.default])),
                use(){ return this.store; }
            })
        };
        if (id === "@utils/discord") return {copyWithToast:link=>state.copied=link};
        if (id === "@webpack") return {findByPropsLazy:()=>({
            toggleLocalMute:id=>{state.muted=false;state.unmuted=id;},
            setLoopback:(_,active)=>state.test=active
        })};
        if (id === "@webpack/common") return {
            UserSettingsProtoStore:{frecencyWithoutFetchingLatest:{favoriteGifs:{gifs:{"https://example.org/dog.gif":{}, "https://example.org/cat.gif":{}}}}},
            useStateFromStores:(_,read)=>read(), MediaEngineStore:{isLocalMute:()=>state.muted,getLoopback:()=>false},
            VoiceStateStore:{getVoiceStateForUser:()=>({channelId:"call"})},
            SelectedChannelStore:{getVoiceChannelId:()=>state.channel}, showToast:p=>state.toast=p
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
console.log("audio09 lifecycle and behavior passed in offline Chromium.");
