// SPDX-License-Identifier: GPL-3.0-or-later
import assert from "node:assert/strict";
import { EventEmitter } from "node:events";
import { readFileSync } from "node:fs";
import { createRequire } from "node:module";
import { join, resolve } from "node:path";
import { runInNewContext } from "node:vm";

const base = resolve(process.argv[2]);
const { transformSync } = createRequire(join(base, "package.json"))("esbuild");
const manifest = JSON.parse(readFileSync("catalog/safe16.json", "utf8"));
let session, win, closed = 0, enabled = true;
let account = "one", conflict = false, sound = true, permission = false, timer;
const activities = [];
class Window extends EventEmitter {
    constructor(options) {
        super();
        this.options = options;
        this.webContents = Object.assign(new EventEmitter(), { setWindowOpenHandler: fn => this.popup = fn, isDestroyed: () => false, isCurrentlyAudible: () => sound, isAudioMuted: () => false });
        win = this;
    }
    isDestroyed() { return !!this.dead; }
    destroy() { this.dead = true; this.emit("closed"); }
    async loadURL(url) { this.url = new URL(url); }
    show() { this.shown = true; }
}
const modules = {
    "@utils/types": { __esModule: true, default: p => p, OptionType: {} },
    "@api/Settings": { definePluginSettings: defs => ({ store: Object.fromEntries(Object.entries(defs).map(([k, v]) => [k, v.default])) }) },
    "@webpack/common": { UserStore: { getCurrentUser: () => ({ id: account }) },
        FluxDispatcher: { wait: fn => fn(), dispatch: e => activities.push(e.activity) }, closeModal() {}, Menu: {}, openModal() {}, showToast() {} },
    "@api/PluginManager": { isPluginEnabled: name => name === "SoundcloudRPC" ? conflict : enabled },
    "@components/Button": {},
    "@main/settings": { RendererSettings: { store: { plugins: { SoundcloudRichPresence: { enabled: true }, SoundCordPlayer: { get enabled() { return enabled; } } } } } },
    "node:crypto": { randomUUID: () => "fixture" },
    electron: { BrowserWindow: Window, session: { fromPartition: name => {
        assert(!name.startsWith("persist:"));
        session = Object.assign(new EventEmitter(), {
            webRequest: { onBeforeRequest: fn => session.filter = fn },
            setPermissionCheckHandler: fn => session.permission = fn,
            setPermissionRequestHandler: fn => session.request = fn,
            async clearStorageData() { this.cleared = true; }
        });
        return session;
    } } }
};
function load(name, file = "index.tsx") {
    const source = readFileSync(join(base, "src/userplugins", name, file), "utf8");
    const module = { exports: {} };
    const VencordNative = { pluginHelpers: { SoundCordPlayer: { async close() { closed++; }, async audible() { return api.audible(event); } } } };
    runInNewContext(transformSync(source, { format: "cjs", loader: "tsx", jsxFactory: "jsx" }).code,
        { require: k => { assert(k in modules, k); return modules[k]; }, module, console, URL, VencordNative, confirm: () => permission,
            setTimeout: fn => timer = fn, clearTimeout: () => { timer = undefined; }, jsx: (_, props) => props });
    return module.exports;
}
modules["./link"] = load("SoundCordPlayer", "link.ts");
const stream = load("EquibopStreamFixes").default, player = load("SoundCordPlayer").default;
for (const plugin of [stream, player]) {
    assert.equal(plugin.description, manifest[plugin.name][1]);
    assert(!plugin.required && !plugin.enabledByDefault);
}
const q = Object.freeze({ encode: { width: 1280, height: 720, framerate: 30 }, bitrateMin: 500000, bitrateMax: 3500000 });
assert.equal(stream.tune(q).bitrateTarget, 2211840);
assert.equal(stream.tune({ ...q, bitrateMax: 700000 }).bitrateTarget, 700000);
assert.equal(stream.tune({ ...q, bitrateMin: 3000000 }).bitrateTarget, 3000000);
assert.equal(stream.tune({ encode: q.encode }).bitrateTarget, undefined);
assert.equal(stream.tune({ ...q, encode: { ...q.encode, width: NaN } }).bitrateTarget, undefined);
assert.equal(stream.keyframe(), 5000);
stream.settings.store.keyframeInterval = -2;
assert.equal(stream.keyframe(), 0);
assert(!stream.patches[2].predicate());
function patch(body, replacement) {
    const match = new RegExp(replacement.match.source.replaceAll("\\i", "[a-z]"));
    assert(match.test(body));
    return body.replace(match, replacement.replace);
}
const code = stream.patches[0].replacement.reduce(patch, "({getDefaultGoliveQuality(){return q},init(){return this.getDefaultGoliveQuality()},setGoliveQuality(x){return x}})");
const manager = runInNewContext(code, { q, $self: stream });
assert.equal(manager.init().bitrateTarget, manager.setGoliveQuality(q).bitrateTarget);
assert.equal(patch("this.keyframeInterval=0", stream.patches[1].replacement), "this.keyframeInterval=$self.keyframe()");
assert.equal(patch("this.framerateReductionTimeout=setTimeout(fn,500)", stream.patches[2].replacement), "this.framerateReductionTimeout=void 0&&setTimeout(fn,500)");

const api = load("SoundCordPlayer", "native.ts");
const frame = { url: "https://canary.discord.com/channels/@me" };
const sender = Object.assign(new EventEmitter(), { id: 4, isDestroyed: () => false, mainFrame: frame });
const event = { sender, senderFrame: frame };
const url = "https://soundcloud.com/synthetic/sets/demo";
await assert.rejects(api.openTrack({ sender, senderFrame: { ...frame } }, url));
for (const link of ["https://soundcloud.com@invalid.org/user/track", "https://soundcloud.com/user/track/s-private", "file:///x", "http://soundcloud.com/user/track"]) {
    await assert.rejects(api.openTrack(event, link));
}
enabled = false;
await assert.rejects(api.openTrack(event, url));
enabled = true;
const items = [];
player.contextMenus.message(items, { message: { content: url } });
assert.equal(items.length, 1);
items[0].action();
assert(!win);
await api.openTrack(event, url + "?tracking=dummy");
assert.equal(win.url.origin, "https://w.soundcloud.com");
assert.equal(win.url.searchParams.get("url"), url);
assert.equal(win.url.searchParams.get("auto_play"), "false");
assert(win.shown && win.options.webPreferences.sandbox && !win.options.webPreferences.nodeIntegration);
assert.equal(win.popup().action, "deny");
assert(!session.permission());
session.filter({ resourceType: "mainFrame", url: "https://invalid.org" }, r => assert(r.cancel));
sender.emit("did-start-navigation", { isMainFrame: true, isSameDocument: true });
assert(!win.dead);
modules["../SoundCordPlayer/link"] = modules["./link"];
const presence = load("SoundcloudRichPresence").default;
assert.equal(presence.description, manifest.SoundcloudRichPresence[1]);
assert.throws(() => api.audible({ sender, senderFrame: { ...frame } }));
const begin = presence.toolboxActions["Share SoundCord activity publicly"];
begin();
assert.equal(timer, undefined);
permission = true;
presence.settings.store.link = true;
const settle = () => new Promise(resolve => setImmediate(resolve));
begin(); await settle();
assert.equal(activities.at(-1).details, "demo");
assert.equal(activities.at(-1).state, "Playlist by synthetic");
assert.equal(activities.at(-1).metadata.button_urls[0], url);
await timer(); assert.equal(activities.length, 1);
sound = false; await timer(); assert.equal(activities.at(-1), null);
sound = true; await timer(); assert.equal(activities.at(-1).type, 2);
conflict = true; await timer(); assert.equal(activities.at(-1), null);
assert.equal(timer, undefined);
conflict = false;
begin(); await settle();
account = "two"; await timer(); assert.equal(activities.at(-1), null);
assert.equal(timer, undefined);
begin(); presence.flux.LOGOUT(); await settle();
assert.equal(activities.at(-1), null);
begin(); await settle();
sender.emit("render-process-gone");
await timer(); assert.equal(activities.at(-1), null);
presence.stop(); assert.equal(timer, undefined);
assert(win.dead && session.cleared);
assert.equal(sender.eventNames().length, 0);
player.stop();
player.flux.LOGOUT();
assert.equal(closed, 2);
console.log("1.6 bounded stream encoder and isolated SoundCord player and consent-based presence fixtures passed.");
