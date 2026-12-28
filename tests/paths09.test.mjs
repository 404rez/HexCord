import { strict as assert } from "node:assert";
import { readFileSync } from "node:fs";
import { createRequire } from "node:module";
import { join, resolve } from "node:path";
import { pathToFileURL } from "node:url";
import { runInNewContext } from "node:vm";

export function fixture(group) {
    const base = resolve(process.argv[2]);
    const { transformSync } = createRequire(join(base, "package.json"))("esbuild");
    const dir = process.argv.includes("--source") ? "userplugins" : join(base, "src/userplugins");
    const handlers = new Map(), timers = new Map(), observers = new Set(), db = new Map();
    const routes = [], modals = [], notices = [], roots = new Set();
    function events() {
        return {
            addEventListener(type, fn) {
                if (!handlers.has(type)) handlers.set(type, new Set());
                handlers.get(type).add(fn);
            },
            removeEventListener(type, fn) { assert(handlers.get(type).delete(fn), type); }
        };
    }
    const document = {
        ...events(), hasFocus: () => true, visibilityState: "visible", querySelector: () => null,
        body: { append() {} }, createElement: () => ({ style: {}, remove() {}, setAttribute() {} })
    };
    const watch = {
        addChangeListener: fn => observers.add(fn),
        removeChangeListener: fn => assert(observers.delete(fn))
    };
    const msg = { id: "m", channel_id: "c", author: { id: "u", username: "Alice" },
        content: "Demo https://example.test ||private||", timestamp: Date.UTC(2025, 5, 1),
        mentions: [{ id: "me" }] };
    const channel = id => ({ id, guild_id: "g", name: id + " chat", isNSFW: () => false });
    const host = {
        UserStore: { ...watch, getCurrentUser: () => ({ id: "me" }) },
        ChannelStore: { getChannel: channel, getChannelIds: () => ["c"], getMutableGuildChannelsForGuild: () => [channel("c")] },
        GuildStore: { getGuild: () => ({ name: "Team" }) },
        SelectedChannelStore: { ...watch, getChannelId: () => "s" },
        MessageStore: { getLastMessage: () => msg, getMessages: () => ({ _array: [msg] }) },
        UserGuildSettingsStore: { isGuildOrCategoryOrChannelMuted: () => false },
        RelationshipStore: { isBlocked: () => false },
        Menu: { MenuItem: "item" },
        SettingsRouter: { openUserSettings: name => routes.push(name) },
        DraftStore: { getDraft: () => "" }, DraftType: { ChannelMessage: 1 },
        ChannelRouter: { transitionToChannel: id => routes.push(id) },
        NavigationRouter: { transitionTo: path => routes.push(path), transitionToGuild: id => routes.push(id) },
        PrivateChannelSortStore: { getPrivateChannelIds: () => ["dm"] },
        SortedGuildStore: { getFlattenedGuildIds: () => ["g"] },
        ReadStateStore: { getMentionCount: id => id === "c" ? 1 : 0 },
        UserSettingsActionCreators: { FrecencyUserSettingsActionCreators: { getCurrentValue: () => ({
            guildAndChannelFrecency: { guildAndChannels: { a: { totalUses: 2 }, c: { totalUses: 5 }, hidden: { totalUses: 10 } } }
        }) } },
        PermissionStore: { can: (_, c) => c.id !== "hidden" }, PermissionsBits: { VIEW_CHANNEL: 1 },
        createRoot: el => { roots.add(el); return { render() {}, unmount: () => assert(roots.delete(el)) }; },
        showToast: msg => notices.push(msg),
        openModal: (_, { modalKey }) => modals.push(modalKey),
        closeModal() {}
    };
    const stubs = {
        "@api/PluginManager": { isPluginEnabled: name => name === "Demo", plugins: {
            Demo: { name: "Demo", toolboxActions: { "Run demo": () => routes.push("ran") } },
            Off: { name: "Off", toolboxActions: { "Run disabled": () => assert.fail() } }
        } },
        "@api/Settings": { definePluginSettings: defs => ({ store: Object.fromEntries(Object.entries(defs).map(([k, v]) => [k, v.default])) }) },
        "@api/DataStore": {
            get: async key => db.get(key),
            update: async (key, fn) => db.set(key, fn(db.get(key))),
            del: async key => db.delete(key)
        },
        "@webpack/common": host, "@components/Icons": {}, "@components/Button": { Button: "button" },
        "@components/settings": { openPluginModal: p => routes.push(p.name) },
        "@utils/types": Object.assign(def => def, { OptionType: { NUMBER: 1, BOOLEAN: 2, STRING: 3 } }),
        "@utils/discord": { openPrivateChannel: id => routes.push(id) }
    };
    class Element {}
    function load(file) {
        const code = readFileSync(join(dir, file), "utf8");
        assert.equal(code, readFileSync(join("userplugins", file), "utf8"));
        assert(!/\b(fetch|XMLHttpRequest|WebSocket|eval|getToken|localStorage|child_process)\b/.test(code));
        const context = {
            module: { exports: {} }, Element, window: events(), document, performance: { now: () => 10 },
            require: id => { assert(Object.hasOwn(stubs, id), id); return stubs[id]; },
            setInterval: (fn, delay) => { timers.set(fn, delay); return fn; },
            clearInterval: id => assert(timers.delete(id)), crypto: { randomUUID: () => "unique" },
            create: (type, props, ...children) => ({ type, ...props, children: children.flat() })
        };
        runInNewContext(transformSync(code, { loader: "tsx", jsxFactory: "create", jsxFragment: "Fragment", format: "cjs" }).code,
            { ...context, Fragment: "fragment" });
        return context.module.exports;
    }
    if (group === "paths09") {
        stubs["./search"] = stubs["../CommandPalette/search"] = load("CommandPalette/search.tsx");
    }
    const plugins = {};
    for (const [name, [, description]] of Object.entries(JSON.parse(readFileSync("catalog/"+group + ".json", "utf8")))) {
        const mod = load(name + "/index.tsx");
        assert.equal(mod.default.name, name);
        assert.equal(mod.default.description, description);
        assert(!mod.default.required && !mod.default.enabledByDefault);
        plugins[name] = mod;
        mod.default.start?.();
    }
    function send(type, props) {
        for (const fn of handlers.get(type) ?? []) fn({ preventDefault() {}, stopPropagation() {}, getModifierState: () => false, key: "", ...props });
    }
    function stop() {
        for (const mod of Object.values(plugins)) mod.default.stop?.();
        for (const [type, listeners] of handlers) assert.equal(listeners.size, 0, type);
        assert(!timers.size && !observers.size && !roots.size);
    }
    return { plugins, msg, host, routes, notices, modals, db, send, stop, timers, roots, Element };
}

if (import.meta.url === pathToFileURL(resolve(process.argv[1])).href) {
    const { plugins, msg, host, routes, modals, send, stop, Element } = fixture("paths09");
    const mention = plugins.AutoJumpToMention.default.flux.MESSAGE_CREATE;
    host.DraftStore.getDraft = () => "draft";
    mention({ message: msg });
    assert(!routes.length);
    host.DraftStore.getDraft = () => "";
    mention({ message: msg });
    assert.equal(routes.pop(), "/channels/g/c/m");
    mention({ message: msg });
    assert(!routes.length);
    for (const [keys, expected] of [[{ altKey: true, shiftKey: true }, "dm"], [{ ctrlKey: true, altKey: true }, "g"], [{ ctrlKey: true, shiftKey: true }, "c"]]) {
        send("keydown", { ...keys, code: "Digit1" });
        assert.equal(routes.pop(), expected);
    }
    let blocked = 0;
    send("mousedown", { button: 1 });
    send("paste", { preventDefault: () => blocked++ });
    assert.equal(blocked, 1);
    plugins.MiddleClickTweaks.default.settings.store.links = true;
    const target = new Element();
    target.closest = () => ({ getAttribute: () => "/test", matches: () => false, querySelector: () => null });
    send("auxclick", { button: 1, target, preventDefault: () => blocked++ });
    assert.equal(blocked, 2);
    const labels = plugins.Vimium.labels(280, "aaa");
    assert.equal(new Set(labels).size, 280);
    assert.equal(new Set(labels.map(k => k.length)).size, 1);
    for (const letter of ["S", "P", "F"]) {
        send("keydown", { code: "Key" + letter, altKey: true, shiftKey: true });
        assert.equal(modals.pop(), "hc-find-" + letter);
    }
    const rows = plugins.FrequentQuickSwitcher.findChannels("chat");
    assert.equal(rows.length, 2);
    rows[0].run();
    assert.equal(routes.pop(), "c");
    const search = plugins.DeepSearch.results;
    assert.equal(search("from:bob").length, 0);
    assert.equal(search("before:2025-01-01").length, 0);
    search("from:alice in:* has:link after:2025-01-01 demo")[0].run();
    assert.equal(routes.pop(), "/channels/g/c/m");
    assert(!plugins.CommandPalette.actions("Run disabled").length);
    plugins.CommandPalette.actions("Run demo")[0].run();
    assert.equal(routes.pop(), "ran");
    assert.match(plugins.CommandPalette.actions("")[0].label, /Run demo/);
    stop();
    console.log("Seven navigation and search fixtures passed");
}
