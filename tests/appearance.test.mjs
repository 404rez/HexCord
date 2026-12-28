import { strict as assert } from "node:assert";
import { readFileSync } from "node:fs";
import { spawnSync } from "node:child_process";
import { createRequire } from "node:module";
import { join, resolve } from "node:path";

const base = resolve(process.argv[2]);
const { transformSync } = createRequire(join(base, "package.json"))("esbuild");
const manifest = JSON.parse(readFileSync("catalog/appearance.json", "utf8"));
const read = file => readFileSync(file, "utf8").replaceAll("\r\n", "\n");
const plugins = Object.keys(manifest).map(name => {
    const file = join("userplugins", name, "index.ts");
    const source = read(join(base, "src", file));
    assert.equal(source, read(file));
    const { code } = transformSync(source, { loader: "ts", format: "cjs" });
    return `plugins.${name} = (() => { const module = {exports:{}}; ${code}\nreturn module.exports.default; })();`;
});

async function exercise(plugins) {
    function check(ok, label) { if (!ok) throw new Error(label); }
    const { Title, PrivacyCurtain, FontLoader, CleanerDiscord, MotionBlur, LivingAccent } = plugins;
    for (const [name, plugin] of Object.entries(plugins)) {
        check(name === plugin.name && !plugin.required && !plugin.enabledByDefault && !plugin.patches && !plugin.commands, name);
        plugin.start();
        plugin.stop();
    }
    const set = (p, key, value) => {
        p.settings.store[key] = value;
        p.settings.options[key].onChange?.(value);
    };
    document.title = "Discord | A";
    Title.start();
    check(document.title === "HexCord | A", "title prefix");
    document.title = "B";
    await Promise.resolve();
    check(document.title === "HexCord | B", "title observer");
    set(Title, "privateTitle", true);
    check(document.title === "HexCord", "private title");
    Title.stop();
    check(document.title === "B", "title restore");

    document.body.innerHTML = '<div id="app-mount"><div class="privateChannels_x"><a href="/quests">Quests</a></div><div class="nowPlayingColumn_x"></div><div class="chatContent_x"></div><div class="pd-shell"></div></div>';
    const style = selector => getComputedStyle(document.querySelector(selector));
    CleanerDiscord.start();
    check(style("a").display === "none" && style(".nowPlayingColumn_x").display === "none", "cleaner");
    set(CleanerDiscord, "quests", false);
    check(style("a").display !== "none", "restore quests");
    CleanerDiscord.stop();
    check(style(".nowPlayingColumn_x").display !== "none", "restore activity");

    FontLoader.start();
    const font = key => style("#app-mount").getPropertyValue("--font-" + key);
    check(font("primary").includes("Segoe UI") && !font("code"), "installed font");
    set(FontLoader, "code", true);
    check(font("code").includes("Segoe UI"), "optional code font");
    set(FontLoader, "family", 'Bad";}body{display:none}');
    check(!font("primary") && style("body").display !== "none", "font injection rejection");
    FontLoader.stop();

    const chat = document.querySelector(".chatContent_x");
    MotionBlur.start();
    chat.dispatchEvent(new Event("scroll"));
    check(chat.getAnimations().length === 1, "scroll effect");
    MotionBlur.stop();
    check(!chat.getAnimations().length, "animation cancelled");
    chat.dispatchEvent(new Event("scroll"));
    check(!chat.getAnimations().length, "scroll detached");

    const realNow = Date.now;
    let now = realNow();
    Date.now = () => now;
    const schedule = window.setTimeout;
    const clear = window.clearTimeout;
    let idle;
    window.setTimeout = cb => { idle = cb; return 123; };
    window.clearTimeout = id => { if (id === 123) idle = undefined; };
    PrivacyCurtain.start();
    now += 301000;
    idle();
    check(style("[role=status]").display === "grid", "idle curtain");
    window.dispatchEvent(new KeyboardEvent("keydown"));
    check(style("[role=status]").display === "none", "wake curtain");
    PrivacyCurtain.stop();
    check(!idle && !document.querySelector("[role=status]"), "curtain cleanup");
    window.setTimeout = schedule;
    window.clearTimeout = clear;
    Date.now = realNow;

    let image;
    const OriginalImage = window.Image;
    window.Image = function () {
        image = document.createElement("canvas");
        const ctx = image.getContext("2d");
        ctx.fillStyle = "red";
        ctx.fillRect(0, 0, image.width, image.height);
        return image;
    };
    LivingAccent.start();
    const play = url => LivingAccent.flux.SPOTIFY_PLAYER_STATE({ isPlaying: true, track: { album: { image: { url } } } });
    const accent = () => style(".pd-shell").getPropertyValue("--pd-accent");
    play("https://example.org/test");
    check(!image, "reject non-Spotify URLs");
    play("https://i.scdn.co/image/" + "a".repeat(40));
    image.onload();
    check(accent() === "rgb(255,132,132)", "album color");
    LivingAccent.flux.SPOTIFY_PLAYER_STATE({ isPlaying: false });
    check(!accent(), "pause reset");
    play("https://i.scdn.co/image/" + "b".repeat(40));
    const stale = image.onload;
    LivingAccent.stop();
    stale();
    window.Image = OriginalImage;
    check(!accent() && !document.querySelector("style"), "style cleanup");
}

const program = `async () => {
    const plugins = {};
    function require(id) {
        if (id === "@utils/types") return { __esModule: true, default: p => p, OptionType: {} };
        if (id === "@api/Settings") return {
            Settings: { plugins: {} }, definePluginSettings: options => ({
                options, store: Object.fromEntries(Object.entries(options).map(([k, v]) => [k, v.default]))
            })
        };
        throw new Error(id);
    }
    ${plugins.join("\n")}
    await (${exercise})(plugins);
}`;
const result = spawnSync("python", ["-X", "utf8", "-c", `
import sys
from playwright.sync_api import sync_playwright
with sync_playwright() as pw:
    browser = pw.chromium.launch(channel="chromium", headless=True)
    page = browser.new_page(offline=True, reduced_motion="no-preference")
    page.evaluate(sys.stdin.read())
    browser.close()
`], { input: program, encoding: "utf8" });
if (result.error) throw result.error;
assert.equal(result.status, 0, result.stderr);
console.log("Appearance lifecycle and behavior passed in offline Chromium.");
