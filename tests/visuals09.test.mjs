import { strict as assert } from "node:assert";
import { readFileSync } from "node:fs";
import { spawnSync } from "node:child_process";
import { createRequire } from "node:module";
import { join, resolve } from "node:path";

const base = resolve(process.argv[2]);
const { transformSync } = createRequire(join(base, "package.json"))("esbuild");
const manifest = JSON.parse(readFileSync("catalog/visuals09.json", "utf8"));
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
    const { Declutter, GameMode, CollapsibleUI, TopBar, BannersEverywhere, StreamProof, Classify,
        CustomTimestamps, LiveWallpaper, AutoScroll } = plugins;
    document.body.innerHTML = '<div id="app-mount"><div class="chat_abc123"><div class="toolbar_abc123"></div></div><div class="avatarDecoration_123456"></div><div class="membersWrap_aa1111"></div><div id="chat-messages-1"><time datetime="2026-03-04"></time><div id="message-content-1">Sample</div></div></div>';
    const el = selector => document.querySelector(selector);
    const style = selector => getComputedStyle(el(selector));
    Declutter.start();
    check(style(".avatarDecoration_123456").display === "none", "avatar hidden");
    set(Declutter, "decor", false);
    check(style(".avatarDecoration_123456").display !== "none", "avatar visible");
    Declutter.stop();
    GameMode.start();
    const focus = document.hasFocus;
    document.hasFocus = () => false;
    window.dispatchEvent(new Event("blur"));
    check(style("time").animationPlayState === "paused", "background pause");
    document.hasFocus = focus;
    GameMode.stop();
    check(style("time").animationPlayState === "running", "resume");
    const hotkey = code => window.dispatchEvent(new KeyboardEvent("keydown", { code, altKey: true, shiftKey: true }));
    CollapsibleUI.start();
    check(style(".membersWrap_aa1111").maxWidth === "22px", "collapse");
    hotkey("KeyU");
    check(style(".membersWrap_aa1111").maxWidth === "none", "expand");
    CollapsibleUI.stop();
    TopBar.start();
    check(el(".toolbar_abc123").textContent.includes("42 ms"), "gateway ping");
    TopBar.stop();
    check(!el(".toolbar_abc123").childElementCount, "toolbar removed");
    const props = { type: "guild", user: { id: "1" } };
    check(BannersEverywhere.renderMemberListDecorator(props).props.src.endsWith(".png?size=128"), "static banner");
    check(!BannersEverywhere.renderMemberListDecorator({...props,type:"dm"}), "guild only");
    StreamProof.start();
    hotkey("KeyP");
    check(style("#message-content-1").filter.includes("blur"), "manual blur");
    el("#message-content-1").click();
    check(style("#message-content-1").filter === "none", "reveal");
    StreamProof.stop();
    Classify.start();
    check(el("[data-hc-class~=toolbar]"), "stable selector");
    el(".toolbar_abc123").className = "newName_abc123";
    await Promise.resolve();
    check(el("[data-hc-class~=newName]"), "class mutation");
    Classify.stop();
    CustomTimestamps.start();
    check(el("time").dataset.hcTime === "MMM D, HH:mm", "cozy");
    set(CustomTimestamps, "cozy", "LLL");
    check(el("time").dataset.hcTime === "LLL", "new format");
    CustomTimestamps.stop();
    LiveWallpaper.start();
    await new Promise(resolve => setTimeout(resolve, 10));
    check(el("img")?.src.startsWith("blob:"), "local blob");
    set(LiveWallpaper, "opacity", 20);
    check(style("img").opacity === "0.2", "wallpaper opacity");
    LiveWallpaper.stop();
    const viewport = el("#app-mount");
    viewport.style.cssText = "height:20px;overflow:auto";
    viewport.firstChild.style.height = "600px";
    AutoScroll.start();
    viewport.dispatchEvent(new MouseEvent("mousedown", { button: 1, bubbles: true }));
    window.dispatchEvent(new MouseEvent("mousemove", { clientY: 120 }));
    for (let i = 0; i < 4; i++) await new Promise(requestAnimationFrame);
    check(viewport.scrollTop > 0, "scroll movement");
    AutoScroll.stop();
    check(!el("style,img,[data-hc-class],[data-hc-time],[data-hc-revealed]"), "clean shutdown");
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
        if (id === "@webpack") return {findStoreLazy:()=>({getPing:()=>42})};
        if (id === "@api/DataStore") return {get:async()=>new Blob(["image"], {type:"image/png"})};
        const store = {addChangeListener(){},removeChangeListener(){},getChannelId:()=>"1"};
        if (id === "@webpack/common") return {
            UserProfileStore:{getUserProfile:()=>({banner:"a_"+"a".repeat(32)})},
            SelectedChannelStore:store,StreamerModeStore:store,
            moment:()=>({format:f=>f}), showToast:value=>{throw new Error(value.text);}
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
console.log("visuals09 lifecycle and behavior passed in offline Chromium.");
