import { strict as assert } from "node:assert";
import { readFileSync } from "node:fs";
import { createRequire } from "node:module";
import { join, resolve } from "node:path";
import { runInNewContext } from "node:vm";

const base = resolve(process.argv[2]);
const { transformSync } = createRequire(join(base, "package.json"))("esbuild");
const source = process.argv[3] || join(base, "src/userplugins");
const events = [], routes = [], requests = [], modals = [], closed = [];
let selected = "a", user = "12345678901234567", response;
const listeners = new Set(), keys = new Map();
const channel = id => id === "missing" ? undefined : { id, name: id, guild_id: "g", isPrivate: () => false };
const host = {
    SettingsRouter: { openUserSettings: name => events.push(name) },
    ChannelStore: { getChannel: channel },
    SelectedChannelStore: {
        getChannelId: () => selected,
        addChangeListener: fn => listeners.add(fn),
        removeChangeListener: fn => assert(listeners.delete(fn))
    },
    UserStore: { getCurrentUser: () => ({ id: user }) },
    GuildStore: { getGuild: () => ({ name: "Test server" }) },
    DraftType: { ChannelMessage: 1 },
    DraftStore: { getState: () => ({
        [user]: { a: { 1: { draft: "later", timestamp: 2 } }, b: { 1: { draft: " " } }, missing: { 1: { draft: "first", timestamp: 1 } } },
        other: { c: { 1: { draft: "other account", timestamp: 3 } } }
    }) },
    Menu: { MenuItem: "item" },
    RestAPI: { get: request => { requests.push(request); return response; } },
    Constants: { Endpoints: { MESSAGES: id => "messages/" + id, SEARCH_GUILD: id => "search/" + id } },
    NavigationRouter: { transitionTo: path => routes.push(path) },
    showToast: msg => events.push(msg.variant),
    openModal: (fn, { modalKey }) => modals.push(modalKey),
    closeModal: key => closed.push(key)
};
const stubs = {
    "@webpack/common": host,
    "@components/Button": { Button: "button" },
    "@components/ErrorBoundary": { wrap: fn => fn },
    "@components/Icons": {},
    "@api/ChatButtons": { ChatBarButton: "chat" },
    "@api/Settings": { definePluginSettings: () => ({ store: { limit: 2, shortcut: true } }) },
    "@api/DataStore": { get: key => { events.push(key); return {}; } },
    "@utils/types": Object.assign(fn => fn, { OptionType: { NUMBER: 1, BOOLEAN: 2 } }),
    "./style.css?managed": "test"
};
function load(name) {
    const file = join(source, name, "index.tsx");
    const code = readFileSync(file, "utf8");
    assert.equal(code, readFileSync(join("userplugins", name, "index.tsx"), "utf8"));
    const context = {
        module: { exports: {} },
        require: id => { assert(Object.hasOwn(stubs, id), id); return stubs[id]; },
        create: (_, props) => props,
        window: {
            addEventListener: (key, fn) => keys.set(key, fn),
            removeEventListener: (key, fn) => { assert.equal(keys.get(key), fn); keys.delete(key); }
        }
    };
    runInNewContext(transformSync(code, { loader: "tsx", jsxFactory: "create", format: "cjs" }).code, context);
    const plugin = context.module.exports.default;
    assert.equal(plugin.name, name);
    assert(!plugin.enabledByDefault && !plugin.required);
    return context.module.exports;
}
const recent = load("RecentChannelSwitcher");
for (let run = 0; run < 2; run++) {
    selected = "a";
    recent.default.start();
    assert.equal(listeners.size, 1);
    assert.deepEqual([...recent.recentIds()], ["a"]);
    for (selected of ["b", "c", "b"]) listeners.forEach(fn => fn());
    assert.deepEqual([...recent.recentIds()], ["b", "c"]);
    keys.get("keydown")({ code: "KeyJ", altKey: true, shiftKey: true, repeat: true });
    assert.equal(modals.length, 0);
    keys.get("keydown")({ code: "KeyJ", altKey: true, shiftKey: true, preventDefault() {} });
    assert.equal(modals.pop(), "hc-recent-channels");
    user += "0";
    assert.equal(recent.recentIds().length, 0);
    recent.default.stop();
    assert(!keys.size && !listeners.size);
}
const notes = load("ChannelNotes");
const old = notes.revise(undefined, "a", " hello ");
assert.equal(old.a.text, "hello");
assert.equal(notes.revise(old, "b", "x".repeat(5000)).b.text.length, 4000);
assert(!notes.revise(old, "a", " ").a && old.a);
const noteMenu = [];
notes.default.contextMenus["channel-context"](noteMenu, { channel: channel("a") });
const opening = noteMenu[0].action();
notes.default.stop();
await opening;
assert.equal(events.pop(), "hc-notes:" + user);
assert(!modals.length);
const drafts = load("DraftNavigator");
assert.deepEqual(Array.from(drafts.getDrafts(), d => [d.content, d.available]), [["later", true], ["first", false]]);
drafts.default.stop();
assert.equal(closed.pop(), "vc-draftNavigator");
const dm = load("DirectMessageOpener");
assert(dm.validRecipient("111111111111111111"));
for (const value of [user, "1234", "-111111111111111111", "99999999999999999999"]) assert(!dm.validRecipient(value));
dm.default.chatBarButton.render({ isMainChat: true }).onClick();
dm.default.stop();
assert.equal(modals.pop(), closed.pop());
const plugins = load("PluginsShortcutButton").default.chatBarButton;
assert.equal(plugins.render({ isMainChat: false }), null);
plugins.render({ isMainChat: true }).onClick();
assert.equal(events.pop(), "vencord_plugins_panel");
const jump = load("JumpTo").default;
const context = [], messages = [];
jump.contextMenus["channel-context"](context, { channel: channel("a") });
response = { body: [{ id: "first" }] };
await context[0].action();
assert.equal(routes.pop(), "/channels/g/a/first");
assert.equal(requests.pop().query.after, "0");
jump.contextMenus.message(messages, { message: { channel_id: "b", author: { id: "u" } } });
response = { body: { messages: [[{ id: "context" }, { id: "hit", channel_id: "b", author: { id: "u" } }]] } };
await messages[1].action();
assert.equal(routes.pop(), "/channels/g/b/hit");
assert.equal(requests.pop().query.sort_order, "desc");
response = Promise.reject(new Error("offline"));
await context[1].action();
assert.equal(events.pop(), "critical");
response = { body: [{ id: "cancelled" }] };
const pending = context[1].action();
jump.stop();
await pending;
assert(!routes.length);
console.log("Six navigation plugin fixtures passed.");
