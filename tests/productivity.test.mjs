import { strict as assert } from "node:assert";
import { readFileSync } from "node:fs";
import { createRequire } from "node:module";
import { join, resolve } from "node:path";
import { runInNewContext } from "node:vm";

const base = resolve(process.argv[2]);
const { transformSync } = createRequire(join(base, "package.json"))("esbuild");
const source = process.argv.includes("--source") ? "userplugins" : join(base, "src/userplugins");
const db = new Map(), timers = new Map(), notices = [], routes = [], listeners = new Set(), modals = [];
let user = "a", counter = 0, now = Date.now();
const host = {
    ChannelStore: { getChannel: () => ({ guild_id: "g", name: "work" }) },
    GuildStore: { getGuild: () => ({ name: "Testing" }) },
    UserStore: {
        getCurrentUser: () => ({ id: user }),
        addChangeListener: fn => listeners.add(fn),
        removeChangeListener: fn => assert(listeners.delete(fn))
    },
    NavigationRouter: { transitionTo: path => routes.push(path) },
    showToast() {},
    Menu: { MenuItem: "item" },
    openModal: (_, { modalKey }) => modals.push(modalKey),
    closeModal() {}
};
const stubs = {
    "@webpack/common": host,
    "@components/Button": { Button: "button" },
    "@components/Icons": {},
    "@api/ChatButtons": { ChatBarButton: "chat" },
    "@api/Notifications": { showNotification: async data => notices.push(data) },
    "@api/DataStore": {
        get: async key => db.get(key),
        update: async (key, fn) => db.set(key, fn(db.get(key)))
    },
    "@utils/types": def => def,
    "@utils/discord": {}
};
function load(name) {
    const file = join(source, name, "index.tsx");
    const code = readFileSync(file, "utf8");
    assert.equal(code, readFileSync(join("userplugins", name, "index.tsx"), "utf8"));
    const context = {
        module: { exports: {} },
        require: id => { assert(Object.hasOwn(stubs, id), id); return stubs[id]; },
        create: (_, props, ...children) => ({ ...props, children: children.flat() }),
        Date: class extends Date { static now() { return now; } },
        setTimeout: (callback, delay) => { timers.set(++counter, { callback, delay }); return counter; },
        clearTimeout: id => timers.delete(id)
    };
    runInNewContext(transformSync(code, { loader: "tsx", jsxFactory: "create", format: "cjs" }).code, context);
    const plugin = context.module.exports.default;
    assert.equal(plugin.name, name);
    assert(!plugin.enabledByDefault && !plugin.required);
    return context.module.exports;
}
const msg = { id: "m", channel_id: "c", content: "Demo".repeat(90), author: { username: "Alice" } };
const bookmarks = load("Bookmarks");
const save = bookmarks.default.messagePopoverButton.render(msg).onClick;
await save();
await save();
const items = db.get("hc-bookmarks:a");
assert.equal(items.length, 1);
assert.equal(items[0].text.length, 140);
for (const term of ["alice", "TEST", "work", "demo"]) assert.equal(bookmarks.searchBookmarks(items, term).length, 1);
assert(!bookmarks.searchBookmarks(items, "absent").length);
user = "b";
await save();
assert.equal(db.get("hc-bookmarks:b").length, 1);
const opening = bookmarks.default.toolboxActions["Browse bookmarks"]();
bookmarks.default.stop();
await opening;
assert(!modals.length);
const presets = load("PresetReplies");
assert.deepEqual([...presets.names("{name} says {name} and {id}")], ["name", "id"]);
assert.equal(presets.fill("{a} {b} {constructor}", { a: "$&" }), "$& {b} {constructor}");
const sample = { favorite: false, title: "Résumé", category: "Work", text: "Thanks!" };
assert(presets.matching([sample, { ...sample, favorite: true }], "resume work thanks")[0].favorite);
assert(!presets.matching([sample], "unknown").length);
await presets.default.chatBarButton.render({ channel: { id: "c" }, isMainChat: true }).onClick();
assert.equal(modals.pop(), "hc-replies");
presets.default.stop();
const reminders = load("MessageReminders").default;
const tick = () => new Promise(resolve => setImmediate(resolve));
reminders.start();
await tick();
const menu = [];
reminders.contextMenus.message(menu, { message: msg });
await menu[0].children[0].action();
await tick();
assert.equal(timers.size, 1);
assert.equal([...timers.values()][0].delay, 300000);
assert.equal(db.get("hc-reminders:b")[0].text, undefined);
await menu[0].children[1].action();
await tick();
assert.equal(db.get("hc-reminders:b").length, 1);
assert.equal([...timers.values()][0].delay, 1800000);
reminders.stop();
assert(!timers.size && !listeners.size);
now += 1800001;
reminders.start();
await tick();
assert.equal(notices.length, 1);
assert(!notices[0].body.includes("Demo"));
assert.equal(db.get("hc-reminders:b").length, 0);
notices[0].onClick();
assert.equal(routes.pop(), "/channels/g/c/m");
user = "c";
listeners.forEach(fn => fn());
notices[0].onClick();
assert(!routes.length);
reminders.stop();
await tick();
assert(!timers.size && !listeners.size);
console.log("Bookmarks, preset replies and message reminder fixtures passed.");
