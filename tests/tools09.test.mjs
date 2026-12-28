import { strict as assert } from "node:assert";
import { readFileSync } from "node:fs";
import { createRequire } from "node:module";
import { join, resolve } from "node:path";
import { runInNewContext } from "node:vm";

const base = resolve(process.argv[2]);
const { transformSync } = createRequire(join(base, "package.json"))("esbuild");
const source = process.argv.includes("--source") ? "userplugins" : join(base, "src/userplugins");
const timers = new Map(), db = new Map(), notices = [], local = [], styles = new Set(), keys = new Map();
const id = "12345678901234567";
let now = Date.now(), subscriptions = 0;
const watch = { addChangeListener() { subscriptions++; }, removeChangeListener() { subscriptions--; } };
const host = {
    GuildStore: { ...watch, getGuilds: () => ({ g: { id, name: "Team" } }), getGuild: () => ({ name: "Team" }) },
    SortedGuildStore: { ...watch, getGuildFolders: () => [] },
    ChannelStore: { getChannel: () => ({ guild_id: "g" }), getDMFromUserId: () => "dm" },
    UserStore: { ...watch, getCurrentUser: () => ({ id: "me" }) },
    VoiceStateStore: { ...watch, getVoiceStatesForChannel: () => ({ a: { userId: "friend" } }) },
    SelectedChannelStore: { ...watch, getVoiceChannelId: () => "voice" },
    RelationshipStore: { isFriend: uid => uid === "friend", isBlocked: () => false },
    PermissionsBits: { VIEW_CHANNEL: 1 }, PermissionStore: { can: () => true },
    GuildMemberStore: { getMembers: () => [{ userId: "f", roles: ["r"], nick: "Daisy" }] },
    Menu: { MenuItem: "item" }, closeModal() {}, openModal() {}, showToast() {}
};
const Settings = { enabledThemes: ["one.css", "extra.css"] };
const mocks = {
    "@api/Settings": { Settings, definePluginSettings: defs => ({ store: Object.fromEntries(Object.entries(defs).map(([k, v]) => [k, v.default])) }) },
    "@api/DataStore": { get: async k => db.get(k), update: async (k, fn) => db.set(k, fn(db.get(k))) },
    "@api/Notifications": { showNotification: async data => notices.push(data) },
    "@api/Commands": {
        ApplicationCommandOptionType: { INTEGER: 4, STRING: 3 }, ApplicationCommandInputType: { BUILT_IN: 1 },
        findOption: (args, name) => args[name], sendBotMessage: (channel, content) => local.push([channel, content.content])
    },
    "@utils/types": Object.assign(def => def, { OptionType: { STRING: 1, BOOLEAN: 2, NUMBER: 3 } }),
    "@utils/discord": {}, "@components/Button": { Button: "button" }, "@webpack/common": host
};
const plugins = {};
for (const [name, [kind, description]] of Object.entries(JSON.parse(readFileSync("catalog/tools09.json", "utf8")))) {
    const file = join(name, "index.tsx");
    const code = readFileSync(join(source, file), "utf8");
    assert.equal(code, readFileSync(join("userplugins", file), "utf8"));
    assert(!/\b(fetch|XMLHttpRequest|eval|getToken|localStorage|child_process)\b/.test(code));
    const context = {
        module: { exports: {} }, require: id => { assert(Object.hasOwn(mocks, id), id); return mocks[id]; },
        create: (type, props, ...children) => ({ type, ...props, children: children.flat() }),
        document: { createElement: () => ({ remove() { styles.delete(this); } }), head: { append: el => styles.add(el) } },
        window: { addEventListener: (key, fn) => keys.set(key, fn), removeEventListener: key => keys.delete(key) },
        Date: class extends Date { static now() { return now; } },
        crypto: { randomUUID: () => "fixture" },
        setTimeout: (fn, delay) => { timers.set(fn, delay); return fn; }, clearTimeout: id => timers.delete(id),
        setInterval: () => "timer", clearInterval: id => assert.equal(id, "timer"),
        VencordNative: { themes: { getThemesList: async () => [{ fileName: "one.css" }, { fileName: "two.css" }] } }
    };
    runInNewContext(transformSync(code, { loader: "tsx", jsxFactory: "create", format: "cjs" }).code, context);
    const mod = context.module.exports;
    assert.equal(mod.default.name, name);
    assert.equal(mod.default.description, description);
    assert(!mod.default.required && !mod.default.enabledByDefault);
    assert.equal(!!mod.default.patches, kind === "Patch");
    plugins[name] = mod;
    mod.default.start?.();
}
const tick = () => new Promise(resolve => setImmediate(resolve));
await tick();
const roles = plugins.ClickableRoles;
assert.equal(roles.members("g", "r", "dai")[0].id, "f");
assert.equal(roles.members("g", "other", "").length, 0);
assert.equal(roles.default.wrapRolePill({ role: { id: "r" }, guildId: "g" }, () => "original").children[0], "original");
const advanced = plugins.AdvancedPermissions.default;
assert.equal(advanced.wrapCard("original").children[1], "original");
advanced.settings.store.collapse = false;
assert.equal(advanced.wrapCard("original"), "original");
const patch = rule => new RegExp(rule.match.source.replaceAll("\\i", "[a-z]"));
assert(patch(advanced.patches[0].replacement[0]).test("isExpanded:a,onExpandedChange:"));
assert(patch(advanced.patches[0].replacement[1]).test("permissionUpdates:a}):null,q({roles:a,members:b})"));
assert(patch(roles.default.patches[1].replacement).test("a.b,{...c,key:`section-"));
assert(patch(roles.default.patches[0].replacement).test(".colorString??x;return y(enableTooltip:!1})}):null,a]})"));
const onVoice = plugins.VoiceJoinMessages.default.flux.VOICE_STATE_UPDATES;
onVoice({ voiceStates: [{ userId: "friend", channelId: "voice" }, { userId: "unknown", channelId: "other" }] });
assert(!local.length);
onVoice({ voiceStates: [{ userId: "friend", channelId: "other" }] });
assert.equal(local.pop()[0], "dm");
const hide = [];
plugins.HideServers.default.contextMenus["guild-context"](hide, { guild: { id } });
hide[0].action();
assert.equal(plugins.HideServers.hidden()[0], id);
plugins.HideServers.default.toolboxActions["Restore all server icons"]();
assert(!plugins.HideServers.hidden().length);
assert(!plugins.DisplayServersAsChannels.label(id, '"} @import').includes("@import"));
assert.equal(plugins.DisplayServersAsChannels.label("bad", "name"), "");
await keys.get("keydown")({ key: "ArrowRight", shiftKey: true, ctrlKey: true, preventDefault() {} });
assert.deepEqual([...Settings.enabledThemes], ["two.css"]);
const cmd = plugins.RemindMe.default.commands[0];
assert.equal(cmd.name, "remindme");
const send = amount => cmd.execute({ amount, unit: "m", text: "Test" }, { channel: { id: "c" } });
await send(-1);
assert(!timers.size);
await send(1);
await tick();
assert.equal([...timers.values()][0], 60000);
now += 60000;
await [...timers.keys()][0]();
await tick();
assert.equal(notices.pop().body, "Test");
assert.equal(db.get("hc-text-reminders:me").length, 0);
for (const mod of Object.values(plugins)) mod.default.stop?.();
assert(!subscriptions && !styles.size && !keys.size && !timers.size);
assert.deepEqual([...Settings.enabledThemes], ["one.css", "extra.css"]);
assert.equal(plugins.VoiceStats.duration(db.get("hc-voice:me").friend), "0h 1m 0s");
console.log("Eight server, voice, theme and reminder fixtures passed");
