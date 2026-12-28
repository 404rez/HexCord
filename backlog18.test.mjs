import assert from "node:assert/strict";
import { createRequire } from "node:module";
import { readFileSync } from "node:fs";
import { join, resolve } from "node:path";
import { runInNewContext } from "node:vm";

const root = resolve(process.argv[2]);
const { transformSync } = createRequire(join(root, "package.json"))("esbuild");
const timers = new Map(), notes = new Map(), notifications = [], routes = [];
let user = "111", modal, draft;
const ui = (tag, props, ...children) => ({ tag, props, children });
const common = {
    Menu: {}, ChannelStore: { getChannel: id => id === "3" ? null : { guild_id: "7" } },
    UserStore: { getCurrentUser: () => ({ id: user }) },
    ChannelRouter: { transitionToChannel: id => routes.push(id) },
    SelectedChannelStore: { getChannelId: () => "1" },
    React: { useState: initial => [initial, () => {}] },
    openModal: render => { modal = render({ onClose: () => { modal = undefined; } }); },
    closeModal: () => { modal = undefined; }
};
const imports = {
    "@utils/types": { __esModule: true, default: p => p, OptionType: {} },
    "@api/Settings": { definePluginSettings: defs => {
        const store = Object.fromEntries(Object.entries(defs).map(([k, v]) => [k, v.default]));
        return { store, use: () => store };
    } },
    "@webpack/common": common,
    "@api/Notifications": { showNotification: async n => notifications.push(n) },
    "@api/DataStore": {
        get: async k => notes.get(k),
        set: async (k, v) => notes.set(k, v),
        del: async k => notes.delete(k)
    },
    "@components/Button": {},
    "@utils/discord": { insertTextIntoChatInputBox: text => { draft = text; } }
};
function load(name) {
    const module = { exports: {} };
    const code = readFileSync(join(root, "src/userplugins", name, "index.tsx"), "utf8");
    runInNewContext(transformSync(code, { format: "cjs", loader: "tsx", jsxFactory: "ui" }).code, {
        module, ui, require: key => { assert(Object.hasOwn(imports, key), key); return imports[key]; },
        setTimeout: (fn, delay) => { timers.set(fn, delay); return fn; },
        clearTimeout: fn => timers.delete(fn)
    });
    const plugin = module.exports.default;
    assert.equal(plugin.name, name);
    assert(!plugin.required && !plugin.enabledByDefault);
    return module.exports;
}

const bump = load("AutoBump").default;
const incoming = (channel_id, id = "302050872383242240", description = "Bump done!") =>
    bump.flux.MESSAGE_CREATE({ message: { channel_id, author: { bot: true, id }, embeds: [{ description }] } });
incoming("1");
bump.settings.store.channels = "1, 2 3";
incoming("3");
incoming("1", "spoof");
incoming("1", undefined, "wait");
assert.equal(timers.size, 0);
incoming("1");
incoming("1");
incoming("2");
assert.deepEqual([...timers.values()], [7200000, 7200000]);
bump.flux.CHANNEL_DELETE({ channel: { id: "2" } });
assert.equal(timers.size, 1);
const [expire] = timers.keys();
timers.delete(expire);
expire();
notifications[0].onClick();
assert.deepEqual(routes, ["1"]);
incoming("2");
bump.stop();
assert.equal(timers.size, 0);
notifications[0].onClick();
assert.equal(routes.length, 1);

const { default: uwu, transform } = load("UwULock");
assert.equal(transform("red луна", true, true), "wed вуня");
assert.equal(transform("red луна", false, true), "red вуня");
for (const text of ["||red||", "https://red.io", "<@123> red", "red".repeat(2000)]) assert.equal(transform(text, true, true), "");
const menu = [];
uwu.contextMenus["user-context"](menu, { user: { id: "2" }, guildId: "7" });
const toggle = menu[0].children[1].props.action;
const preview = channel_id => uwu.renderMessageAccessory({ message: { channel_id, author: { id: "2" }, content: "Hello" } });
assert.equal(preview("1"), null);
toggle();
assert.equal(preview("1").children[1], "Hewwo");
assert.equal(preview("3"), null);
user = "222";
assert.equal(preview("1"), null);
user = "111";
toggle();
assert.equal(preview("1"), null);
uwu.stop();

const { default: sticky, storageKey } = load("StickyMessages");
const composer = [];
sticky.contextMenus["textarea-context"](composer, { channel: { id: "1" } });
const open = composer[0].props.action;
const buttons = () => modal.tag(modal.props).children[2].children;
const key = storageKey(user, "1");
assert.notEqual(key, storageKey(user, "2"));
assert.notEqual(key, storageKey("222", "1"));
notes.set(key, " Hello ");
await open();
await buttons()[0].props.onClick();
assert.equal(notes.get(key), "Hello");
await open();
buttons()[1].props.onClick();
assert.equal(draft, "Hello");
await open();
await buttons()[2].props.onClick();
assert.equal(notes.size, 0);
const pending = open();
sticky.stop();
await pending;
assert.equal(modal, undefined);
console.log("Backlog 1.8 passed · DISBOARD timers, local previews, sticky editing and cleanup");
