import { strict as assert } from "node:assert";
import { readFileSync } from "node:fs";
import { spawnSync } from "node:child_process";
import { createRequire } from "node:module";
import { join, resolve } from "node:path";

const base = resolve(process.argv[2]);
const { transformSync } = createRequire(join(base, "package.json"))("esbuild");
const manifest = JSON.parse(readFileSync("catalog/extras09.json", "utf8"));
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
    const { SaveFavoriteGIFs, ToggleVideoBind, ThemeStudio, AutoThemeSwitcher, SmoothType, FavoriteMedia } = plugins;
    SaveFavoriteGIFs.start();
    const exportLinks = SaveFavoriteGIFs.settings.options.action.component().props.onClick;
    exportLinks();
    check(await state.file.text() === "https://example.org/cat.gif", "export HTTPS");
    set(SaveFavoriteGIFs,"json",true);
    exportLinks();
    check(JSON.parse(await state.file.text()).length === 1, "JSON");
    SaveFavoriteGIFs.stop();
    document.body.innerHTML = '<div id="app-mount"><div class="chatContent_a"></div><div contenteditable="true" data-slate-editor="true">test</div></div>';
    ThemeStudio.start();
    set(ThemeStudio,"surface","#123456");
    check(getComputedStyle(document.querySelector(".chatContent_a")).backgroundColor === "rgb(18, 52, 86)", "custom color");
    set(ThemeStudio,"surface","red;}body{display:none");
    ThemeStudio.settings.options.exportTheme.component().props.onClick();
    check(!(await state.file.text()).includes("display:none"), "CSS injection rejected");
    ThemeStudio.stop();
    const themes = document.head.appendChild(document.createElement("style"));
    themes.id = "vencord-themes";
    const urls = ["day","night"].map(v=>URL.createObjectURL(new Blob([v+"{}"],{type:"text/css"})));
    themes.textContent = urls.map(url=>'@import url("'+url+'");').join("");
    set(AutoThemeSwitcher, "light", "day.theme.css");
    set(AutoThemeSwitcher, "dark", "night.theme.css");
    AutoThemeSwitcher.start();
    const styles = () => Array.from(themes.sheet.cssRules, r => r.media.mediaText);
    check(styles().filter(value => value === "not all").length === 1, "disable one import");
    AutoThemeSwitcher.stop();
    check(!styles().includes("not all"), "restore imports");
    themes.remove();
    urls.forEach(url=>URL.revokeObjectURL(url));
    const editor = document.querySelector("[contenteditable]");
    SmoothType.start();
    editor.focus();
    document.getSelection().collapse(editor.firstChild, 2);
    await new Promise(requestAnimationFrame);
    check(editor.hasAttribute("data-hc-caret"), "caret tracks collapsed selection");
    SmoothType.stop();
    check(!editor.hasAttribute("data-hc-caret"), "native caret restored");
    editor.blur();
    FavoriteMedia.start();
    const children = [];
    FavoriteMedia.contextMenus.message(children, {message:{channel_id:"7",id:"8",
        attachments:[{id:"9",filename:"cat.png"}, {id:"10",filename:"report.txt"}]}});
    const [open, save] = children[0].children;
    check(save.length===1, "only media");
    await save[0].props.action();
    await save[0].props.action();
    await open.props.action();
    check(state.entries.length===1 && document.querySelector("dialog").textContent.includes("cat.png"), "saved once");
    document.querySelector("dialog div button").click();
    check(state.jump==="/channels/@me/7/8", "uncached jump");
    FavoriteMedia.stop();
    ToggleVideoBind.start();
    document.dispatchEvent(new KeyboardEvent("keydown",{code:"KeyV",ctrlKey:true,altKey:true}));
    check(!state.action,"ignore synthetic toggles");
    window.testCamera = { state, ToggleVideoBind };
}

const program = `async () => {
    const plugins = {};
    const create = (component, props, ...children) => ({ component, props, children });
    const state = {};
    function require(id) {
        if (id === "@utils/types") return { __esModule: true, default: p => p, OptionType: {} };
        if (id === "@api/Settings") return { Settings: {enabledThemes:['day.theme.css','night.theme.css']},
            definePluginSettings: options => ({
                options, store: Object.fromEntries(Object.entries(options).map(([k, v]) => [k, v.default])),
                use(){ return this.store; }
            })
        };
        if (id === "@utils/web") return {saveFile:file=>state.file=file};
        if (id === "@api/Themes") return {addThemeChangeListener(){},removeThemeChangeListener(){}};
        if (id === "@api/DataStore") return { get:async()=>state.entries, update:async(_,fn)=>state.entries=fn(state.entries) };
        if (id === "@utils/discord") return {};
        if (id === "@webpack/common") return {
            UserSettingsProtoStore:{frecencyWithoutFetchingLatest:{favoriteGifs:{gifs:{"https://example.org/cat.gif":{},"bad":{}}}}},
            Menu:{MenuItem:"menu"},showToast:()=>{},UserStore:{getCurrentUser:()=>({id:"owner"})},
            MessageStore:{getMessage:()=>null},ChannelStore:{getChannel:()=>null},NavigationRouter:{transitionTo:path=>state.jump=path},
            FluxDispatcher:{dispatch:action=>state.action=action},MediaEngineStore:{isVideoEnabled:()=>true},
            SelectedChannelStore:{getVoiceChannelId:()=>"voice"}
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
    page.keyboard.press("Control+Alt+v")
    assert page.evaluate("testCamera.state.action.enabled === false")
    page.evaluate("testCamera.ToggleVideoBind.stop();testCamera.state.action=null")
    page.keyboard.press("Control+Alt+v")
    assert page.evaluate("testCamera.state.action === null")
    browser.close()
`], { input: program, encoding: "utf8" });
if (result.error) throw result.error;
assert.equal(result.status, 0, result.stderr);
console.log("extras09 lifecycle and behavior passed in offline Chromium.");
