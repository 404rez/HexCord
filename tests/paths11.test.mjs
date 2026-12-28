import { strict as assert } from "node:assert";
import { readFileSync } from "node:fs";
import { createRequire } from "node:module";
import { join, resolve } from "node:path";
import { runInNewContext } from "node:vm";
import { webcrypto } from "node:crypto";

const base = resolve(process.argv[2]);
const { transformSync } = createRequire(join(base, "package.json"))("esbuild");
const source = process.argv.includes("--source") ? "userplugins" : join(base, "src/userplugins");
const listeners = new Map(), db = new Map(), jumps = [], styles = new Set(), calls = [];
const users = {
    me: { id: "me", username: "Mine" }, a: { id: "a", username: "Alex", publicFlags: 1 },
    b: { id: "b", username: "Alex2" }
};
const guild = { id: "g", name: "Team", ownerId: "a", joinedAt: new Date(0) };
const guilds = { g: guild, o: { id: "o", ownerId: "me" } };
const channel = { id: "c", type: 0, guild_id: "g", name: "General", isNSFW: () => false, permissionOverwrites: { r: { allow: 4n, deny: 0n } } };
const channels = { c: channel, d: { id: "d", type: 1, recipients: ["a"] }, e: { id: "e", type: 1, recipients: ["b"] }, f: { id: "f", type: 3, ownerId: "a", recipients: ["a"] } };
const members = [{ userId: "a", roles: [], nick: "Sunrise" }, { userId: "me", roles: ["admin"] }];
let allowed = true, current = "me";
const host = {
    UserStore: { getCurrentUser: () => users[current], getUser: id => users[id], getUsers: () => users },
    GuildMemberStore: { getNick: () => "Echo", getMembers: id => id === "g" ? members : [], getMember: (g, id) => members.find(x => x.userId === id) },
    GuildStore: { getGuilds: () => guilds, getGuild: id => guilds[id] },
    GuildRoleStore: { getRolesSnapshot: () => ({ admin: { permissions: 1n } }), getSortedRoles: () => [{ permissions: 2n }] },
    ChannelStore: { getChannel: id => channels[id], getSortedPrivateChannels: () => [channels.d, channels.e, channels.f], getMutableGuildChannelsForGuild: () => ({ c: channel }) },
    SelectedChannelStore: { getChannelId: () => "d" },
    FluxDispatcher: { dispatch: value => calls.push(value) },
    UserProfileStore: { getGuildMemberProfile: () => ({ pronouns: "they", bio: "test" }), getMutualFriendsCount: id => id === "a" ? 2 : 0 },
    RelationshipStore: { getFriendIDs: () => ["a"], isBlocked: id => id === "b", getSince: () => "2020-01-01" },
    ChannelRouter: { transitionToChannel: id => jumps.push(id) },
    Menu: { MenuItem: "item" }, closeModal() {}, showToast() {},
    PermissionsBits: { ADMINISTRATOR: 1n }, PermissionStore: { can: () => allowed },
    RestAPI: { patch: row => calls.push(row), del: row => calls.push(row) }
};
const mocks = {
    "@api/Settings": { definePluginSettings: defs => ({ store: Object.fromEntries(Object.entries(defs).map(([k, v]) => [k, v.default])) }) },
    "@api/DataStore": { get: async k => db.get(k), update: async (k, cb) => { db.set(k, cb(db.get(k))); } },
    "@api/Styles": {}, "@utils/css": { createAndAppendStyle() { const s = { remove: () => styles.delete(s) }; styles.add(s); return s; } },
    "@utils/types": Object.assign(def => def, { OptionType: {} }),
    "@utils/discord": {}, "@utils/web": {}, "@api/PluginManager": { plugins: { Comfort: {}, Essential: { required: true } } }, "@components/settings": {}, "@components/Button": { Button: "button" }, "@webpack/common": host
};
const dom = {
    addEventListener(key, fn) { listeners.set(key, fn); },
    removeEventListener(key, fn) { if (listeners.get(key) === fn) listeners.delete(key); },
    head: { append: style => styles.add(style) }, querySelector: () => null, createElement: () => ({ style: {}, setAttribute() {}, remove() { styles.delete(this); } }), body: { append() {} }
};
function load(file) {
    const code = readFileSync(join(source, file), "utf8");
    assert.equal(code, readFileSync(join("userplugins", file), "utf8"));
    const context = {
        module: { exports: {} }, require: id => { assert(Object.hasOwn(mocks, id), id); return mocks[id]; },
        h: (type, props, ...children) => ({ type, ...props, children: children.flat() }),
        document: dom, window: { ...dom, addEventListener(k, fn) { dom.addEventListener("window-" + k, fn); }, removeEventListener(k, fn) { dom.removeEventListener("window-" + k, fn); } },
        TextEncoder, TextDecoder, crypto: webcrypto
    };
    runInNewContext(transformSync(code, { loader: "tsx", format: "cjs", jsxFactory: "h" }).code, context, { filename: file });
    return context.module.exports;
}
mocks["../CommandPalette/search"] = load("CommandPalette/search.tsx");
mocks["./review"] = mocks["../ServerPruner/review"] = load("ServerPruner/review.tsx");
mocks["./local"] = mocks["../SavedMessages/local"] = load("SavedMessages/local.tsx");
const plugins = {}, parts = {};
for (const [name, [kind, description]] of Object.entries(JSON.parse(readFileSync("catalog/paths11.json", "utf8")))) {
    parts[name] = load(name + "/index.tsx");
    const plugin = plugins[name] = parts[name].default;
    assert.equal(plugin.name, name);
    assert.equal(plugin.description, description);
    assert(!plugin.enabledByDefault && !plugin.required);
    assert.equal(!!plugin.patches, kind === "Patch");
    plugin.start?.();
}
const key = { ctrlKey: true, shiftKey: false, altKey: false, key: "Enter" };
assert(parts.CtrlEnterSave.matches(key));
assert(!parts.CtrlEnterSave.matches({ ...key, isComposing: true }));
plugins.BetterBackreading.settings.store.distance = 10000;
assert.equal(plugins.BetterBackreading.buffer(), 3000);
assert.equal(plugins.BetterBackreading.margin(), "700px");
parts.RecentDMSwitcher.visit("e");
const tab = { ...key, key: "Tab", preventDefault() {}, stopPropagation() {} };
listeners.get("keydown")(tab);
assert.equal(jumps.length, 0);
listeners.get("keyup")({});
assert.deepEqual(jumps, ["e"]);
listeners.get("keydown")(tab);
listeners.get("keydown")({ key: "Escape" });
listeners.get("keyup")({});
assert.equal(jumps.length, 1);
assert.equal(parts.StaffTag.getStaffKind("g", "a"), "owner");
assert.equal(parts.StaffTag.getStaffKind("g", "me"), "admin");
assert.equal(parts.ServerPruner.servers().length, 1);
assert.equal(parts.RelationshipPruner.friends()[0].label, "Alex");
assert.equal(parts.ServerBackup.backup("g").channels[0].permission_overwrites[0].allow, "4");
assert.match(parts.AuditLogChannel.describe({ id: "123", action_type: 22, user_id: "a" }), /Ban · Alex/);
assert.equal(parts.ValidSearch.results("alex").length, 1);
assert.match(parts.ValidSearch.results("sunrise")[0].label, /Team/);
assert.equal(parts.CloseAllDMs.conversations().length, 2);
assert.equal(parts.StaffScanner.scan("g").length, 1);
assert.equal(parts.MutualScanner.scan("g")[0].label, "Alex");
const message = { id: "m", channel_id: "c", content: "sample text", author: users.me };
const items = [];
plugins.SavedMessages.contextMenus.message(items, { message });
await items[0].action();
assert.equal(db.get("hc-self-chat:me")[0].text, message.content);
await parts.IRememberYou.remember({ ...message, author: users.a });
assert(!db.has("hc-contacts:me"));
await parts.IRememberYou.remember(message);
assert(!JSON.stringify(db.get("hc-contacts:me")).includes(message.content));
assert.equal(calls.length, 0);
assert.equal(await parts.AutoNickname.restore("g", "a", "Alias"), false);
assert.equal(await parts.AutoNickname.restore("g", "me", "Alias"), true);
assert.equal(calls.length, 1);
assert.equal(calls[0].url, "/guilds/g/members/@me");
parts.MessageVault.add(message);
parts.MessageVault.add({ ...message, id: "private", channel_id: "d" });
assert.equal(parts.MessageVault.timeline("sample").length, 1);
allowed = false;
assert.equal(parts.MessageVault.timeline("").length, 0);
assert.equal(parts.ServerBackup.backup("g"), undefined);
assert.equal(parts.AuditLogChannel.allowed("g"), false);
allowed = true;
plugins.MessageVault.flux.MESSAGE_DELETE({ id: "m" });
assert.equal(parts.MessageVault.timeline("").length, 0);
const { seal, unlock } = parts.SecureBookmarks;
const secret = "local sample phrase";
const box = await seal(secret, "me", [{ text: "hello" }]);
assert.equal((await unlock(secret, "me", box))[0].text, "hello");
await assert.rejects(unlock(secret, "a", box));
await assert.rejects(unlock("wrong phrase", "me", box));
assert.equal(parts.RolesNahuy.overrides("g", "r")[0].allow, "4");
assert.equal(parts.RolesNahuy.overrides("g", "other").length, 0);
assert.equal(parts.LeaveAllGroups.groups()[0].id, "f");
current = "a";
assert.equal(parts.LeaveAllGroups.groups().length, 0);
current = "me";
assert.equal(parts.QuickChannDelete.manageable("c"), channel);
assert.equal(parts.QuickChannDelete.manageable("f"), undefined);
allowed = false;
assert.equal(parts.QuickChannDelete.manageable("c"), undefined);
assert.equal(parts.RolesNahuy.overrides("g", "r").length, 0);
allowed = true;
assert.equal(calls.length, 1);
parts.Comfort.preset("focus");
assert(!parts.Comfort.rules().includes("animation-duration"));
assert(parts.Comfort.rules().includes("avatarDecoration"));
parts.Comfort.preset("default");
assert.equal(parts.Comfort.rules(), "");
parts.ServerProfilesToolbox.copy("g");
current = "a";
parts.ServerProfilesToolbox.paste();
assert.equal(calls.length, 1);
current = "me";
parts.ServerProfilesToolbox.paste();
assert.equal(calls.length, 3);
assert.equal(calls[1].nickname, "Echo");
assert.equal(calls[2].pronouns, "they");
const kit = names => JSON.stringify({ version: 1, server: "g", plugins: names });
assert.deepEqual([...parts.ServerKits.parse(kit(["Comfort", "Comfort"]), "g")], ["Comfort"]);
assert.throws(() => parts.ServerKits.parse(kit(["Essential"]), "g"));
assert.throws(() => parts.ServerKits.parse(kit(["__proto__"]), "g"));
assert.throws(() => parts.ServerKits.parse(kit(["Comfort"]), "wrong"));
for (const plugin of Object.values(plugins)) plugin.stop?.();
assert.equal(styles.size + listeners.size, 0);
console.log("Passed", Object.keys(plugins).length, "paths11 plugins using mocked stores and real Web Crypto.");
