// SPDX-License-Identifier: GPL-3.0-or-later
import { strict as assert } from "node:assert";
import { readFileSync } from "node:fs";
import { createRequire } from "node:module";
import { join, resolve } from "node:path";
import { runInNewContext } from "node:vm";

const base = resolve(process.argv[2]);
const { transformSync } = createRequire(join(base, "package.json"))("esbuild");
const source = process.argv.includes("--source") ? "userplugins" : join(base, "src/userplugins");
const manifest = JSON.parse(readFileSync("catalog/paths12.json", "utf8"));
const users = {
    "1": { id: "1", username: "Mine" },
    "2": { id: "2", username: "Friend" },
    "3": { id: "3", username: "Admin" }
};
const voice = id => ({ id, guild_id: "g", name: id, type: 2, isNSFW: () => false });
const rooms = {
    c: voice("c"), b: voice("b"), dm: { id: "dm", type: 1, recipients: ["2"] },
    group: { id: "group", type: 3, ownerId: "3", recipients: ["2", "3"] }
};
const messages = [{ id: "5", timestamp: new Date(0), channel_id: "dm", type: 0, author: users["2"], content: "ok", attachments: [] }];
let owner = "1", permitted = true, peers = {}, channel = "dm", mic = "b", status = "online";
const notices = [], toasts = [], joins = [], styles = new Set(), rail = new Set(), timers = new Set(), calls = [], modals = new Map();
const state = { plugins: { BetterBios: { enabled: false } } };
const catalog = { Onboarding: {}, BetterBios: {}, Bookmarks: {} };
const host = {
    UserStore: { getCurrentUser: () => users[owner], getUser: id => users[id] },
    UserProfileStore: { getUserProfile: () => ({ bio: "Cached" }) },
    GuildStore: { getGuilds: () => ({ g: { id: "g" }, h: { id: "h" } }), getGuild: () => ({ ownerId: "3" }) },
    GuildRoleStore: { getRolesSnapshot: () => ({}) }, GuildMemberStore: { getMember: () => ({ roles: [] }) },
    UserGuildSettingsStore: { isMuted: id => id === "h" },
    ChannelStore: { getChannel: id => rooms[id], getSortedPrivateChannels: () => [rooms.dm] },
    MessageStore: { getMessages: id => ({ _array: id === "dm" ? messages : [] }) },
    SelectedChannelStore: { getChannelId: () => channel, getVoiceChannelId: () => "c" },
    VoiceStateStore: { getVoiceStateForUser: () => ({ channelId: mic }), getVoiceStatesForChannel: () => peers },
    PermissionStore: { can: () => permitted },
    PermissionsBits: { ADMINISTRATOR: 1n, KICK_MEMBERS: 2n, BAN_MEMBERS: 4n, MOVE_MEMBERS: 8n },
    RelationshipStore: { isFriend: id => id === "2", isBlocked: () => false, getFriendIDs: () => ["2"] },
    PresenceStore: { getStatus: () => status }, StreamerModeStore: { enabled: false },
    showToast: t => toasts.push(t.text),
    openModal: (fn, { modalKey }) => modals.set(modalKey, fn({ onClose: () => modals.delete(modalKey) })),
    closeModal: key => modals.delete(key),
    Menu: { MenuItem: "item", MenuCheckboxItem: "check" },
    React: { useSyncExternalStore: (_, get) => get() },
    Modal: "modal", RestAPI: { patch: row => calls.push(row), del: row => calls.push(row) }
};
const imports = {
    "@api/Settings": { Settings: state, definePluginSettings: defs => {
        const store = Object.fromEntries(Object.entries(defs).map(([k, v]) => [k, v.default ?? v.options?.find(o => o.default)?.value]));
        return { store, use: () => store };
    } },
    "@webpack/common": host,
    "@utils/types": Object.assign(p => p, { OptionType: {} }),
    "@api/Notifications": { showNotification: n => notices.push(n) },
    "@webpack": { findByPropsLazy: () => ({ selectVoiceChannel: id => joins.push(id) }) },
    "@components/Button": { Button: "button" }, "@utils/discord": {}, "@utils/web": {},
    "@components/settings": {}, "@api/ChatButtons": {},
    "@api/PluginManager": {
        plugins: catalog, isPluginEnabled: n => n === "Onboarding" || !!state.plugins[n]?.enabled,
        pluginRequiresRestart: () => false, startDependenciesRecursive: () => ({ restartNeeded: false, failures: [] }),
        startPlugin: p => { p.started = true; return true; }
    },
    "@api/ServerList": { ServerListRenderPosition: { Above: 0 },
        addServerListElement: (_, c) => rail.add(c), removeServerListElement: (_, c) => rail.delete(c) }
};
const dom = {
    head: { append: style => styles.add(style) },
    createElement() { const style = { remove: () => styles.delete(style) }; return style; }
};
const pieces = {}, plugins = {};
for (const [name, [, description]] of Object.entries(manifest)) {
    const file = join(name, "index.tsx");
    const text = readFileSync(join(source, file), "utf8").replaceAll("\r\n", "\n");
    assert.equal(text, readFileSync(join("userplugins", file), "utf8").replaceAll("\r\n", "\n"));
    const context = {
        module: { exports: {} }, require: id => { assert(Object.hasOwn(imports, id), id); return imports[id]; },
        h: (type, props, ...children) => ({ type, ...props, children: children.flat() }),
        document: dom, URL, queueMicrotask,
        setTimeout: fn => { timers.add(fn); return fn; }, clearTimeout: fn => timers.delete(fn)
    };
    runInNewContext(transformSync(text, { loader: "tsx", format: "cjs", jsxFactory: "h" }).code, context, { filename: file });
    const lib = pieces[name] = context.module.exports;
    const plugin = plugins[name] = lib.default;
    assert.equal(plugin.name, name);
    assert.equal(plugin.description, description);
    assert(!plugin.required && !plugin.enabledByDefault && !plugin.hidden);
    plugin.start?.();
}
const menu = (name, id = "2", type = "user-context") => {
    const out = [];
    plugins[name].contextMenus[type](out, { user: users[id], channel: rooms.c });
    return out[0];
};

assert.equal(styles.size, 2);
assert.equal(timers.size, 1);
assert.equal(pieces.IllegalcordTutorial.steps.length, 4);
plugins.IllegalcordTutorial.toolboxActions["Open HexCord tour"]();
assert(plugins.IllegalcordTutorial.settings.store.seen);
assert.equal(rail.size, 1);
const [indicator] = rail;
assert.equal(indicator()["aria-label"], "1 unanswered DMs");
plugins.Ghosted.flux.MESSAGE_CREATE({ message: { ...messages[0], author: users["1"] } });
assert.equal(indicator(), null);
assert.equal(pieces.DmReadReceipt.indicator(true, messages[0], "2", messages[0]), "Typing…");
assert.equal(pieces.DmReadReceipt.indicator(false, messages[0], "2", { timestamp: -1 }), "Posted later");
assert.equal(pieces.DmReadReceipt.indicator(false, messages[0], "2", messages[0]), "");
assert.equal(pieces.MoveToMe.destination("2").room.id, "c");
menu("MoveToMe").action();
const move = modals.get("hc-move-to-me").children.at(-1);
permitted = false;
await move.onClick();
assert.equal(calls.length, 0);
assert(!pieces.MoveToMe.destination("2"));
permitted = true;
menu("MoveToMe").action();
await modals.get("hc-move-to-me").children.at(-1).onClick();
assert.equal(calls[0].body.channel_id, "c");
assert.equal(calls[0].url, "/guilds/g/members/2");
mic = "c";
assert(!pieces.MoveToMe.destination("2"));
assert.equal(pieces.RandomNick.nickname().length, 10);
plugins.RandomNick.settings.store.length = 99;
assert.equal(pieces.RandomNick.nickname().length, 32);
assert.equal(pieces.PunishmentCommands.build("2", "2h", "@hi"), "!mute 2 2h  hi");
assert.equal(pieces.PunishmentCommands.build("2", "0m", "reason"), "");
assert.equal(pieces.MuteUnmuteServers.candidates(true)[0].id, "g");
assert.equal(pieces.MuteUnmuteServers.candidates(false)[0].id, "h");
menu("PinToVoiceChannel", "2", "channel-context").action();
plugins.PinToVoiceChannel.flux.VOICE_STATE_UPDATES({ voiceStates: [{ userId: "1", oldChannelId: "c" }] });
assert.equal(joins.length, 0);
notices.at(-1).onClick();
assert.deepEqual(joins, ["c"]);
permitted = false;
notices.at(-1).onClick();
assert.equal(joins.length, 1);
permitted = true;
peers = { "3": {} };
pieces.StaffDetector.refresh();
assert(toasts.at(-1).includes("Admin joined"));
peers = {};
pieces.StaffDetector.refresh();
assert(toasts.at(-1).includes("Admin left"));
menu("NotifyUserChanges").action();
pieces.NotifyUserChanges.update("2", "idle");
const count = toasts.length;
pieces.NotifyUserChanges.update("2", "idle");
assert.equal(toasts.length, count);
assert(toasts.at(-1).includes("idle"));
menu("AntiSnitch").action();
const typing = () => plugins.AntiSnitch.flux.TYPING_START({ channelId: "dm", userId: "2" });
typing(); typing();
assert.equal(toasts.length, count + 1);
assert.equal(toasts.at(-1), "Friend is typing");
pieces.ClientSideBlock.toggle("2");
assert(menu("ClientSideBlock").checked);
owner = "3";
assert(!menu("ClientSideBlock").checked);
owner = "1";
pieces.ClientSideBlock.toggle("2");
assert(!menu("ClientSideBlock").checked);
pieces.LastSeen.record("2", "Reaction");
assert(menu("LastSeen").label.includes("Reaction"));
assert(!menu("LastSeen", "3"));
users["2"].username = "Changed";
pieces.PrevNames.track("2");
assert.equal(menu("PrevNames").children[0].label, "@Friend");
pieces.SaveThem.save("2", "hello");
pieces.SaveThem.save("2", "updated");
const saved = plugins.SaveThem.settings.store.saved["1"];
assert.equal(saved.length, 1);
assert.equal(saved[0].note, "updated");
assert(pieces.NameStyleChanger.css("1").includes("#a7e8d0"));
plugins.NameStyleChanger.settings.store.color = "url(unsafe)";
assert.equal(pieces.NameStyleChanger.css("1"), "");
const preset = { label: "one", pronouns: "", bio: "Bio" };
assert.equal(pieces.ProfileSets.upsert([preset], { ...preset, bio: "New" })[0].bio, "New");
assert.equal(pieces.ProfileSets.upsert([], { ...preset, bio: "x".repeat(191) }).length, 0);
assert.throws(() => pieces.ClearActivityHistory.endpoint("../other"));
assert(pieces.ClearActivityHistory.endpoint("123").endsWith("/123/history"));
assert(pieces.HopOn.match("HOP ON FN"));
plugins.HopOn.settings.store.url = "javascript:alert(1)";
assert(!pieces.HopOn.match("hop on fn"));
assert.equal(pieces.Onboarding.enable("Other"), "Unavailable");
assert.equal(pieces.Onboarding.enable("BetterBios"), "Enabled");
assert(catalog.BetterBios.started && state.plugins.BetterBios.enabled);
assert.deepEqual([...pieces.KittycordMenu.pins()], ["Onboarding", "Bookmarks"]);
assert.deepEqual([...pieces.ProfileDrawing.point({ width: 800, height: 540,
    getBoundingClientRect: () => ({ left: 10, top: 20, width: 400, height: 270 }) }, 210, 155)], [400, 270]);
assert.equal(pieces.InviteFriend.recipient().id, "2");
assert.equal(pieces.ExportDM.rows("dm").length, 1);
channel = "c";
assert(!pieces.InviteFriend.recipient());
assert.equal(pieces.ExportDM.rows("c").length, 0);
const rows = [["date", "name", "=cmd", "<script>"]];
assert(pieces.ExportDM.transcript(rows, "csv").includes("'=cmd"));
assert(!pieces.ExportDM.transcript(rows, "html").includes("<script>"));
assert(pieces.ExportDM.transcript(rows, "txt").includes("Files"));
plugins.EventLogs.flux.RELATIONSHIP_ADD({ relationship: { type: 1, id: "2" } });
plugins.EventLogs.toolboxActions["Review session events"]();
assert(modals.has("hc-event-log"));
assert(!pieces.AntiGroup.eligible({ ...rooms.group, ownerId: "2" }));
plugins.AntiGroup.flux.CHANNEL_CREATE({ channel: rooms.group });
assert.equal(calls.length, 1);
notices.at(-1).onClick();
assert(modals.has("hc-new-group"));
owner = "3";
await modals.get("hc-new-group").children.at(-1).onClick();
assert.equal(calls.length, 1);
assert.equal(pieces.ShowOff.palette("red"), "#efe5d6");
assert.equal(pieces.ShowOff.palette("#123abc"), "#123abc");
assert.equal(pieces.CommunityHub.parse([{ sha: "../etc", commit: { message: "x" } }]).length, 0);
assert.equal(pieces.CommunityHub.parse([{ sha: "a".repeat(40), commit: { message: "First\nSecond" } }])[0].title, "First");
for (const plugin of Object.values(plugins)) plugin.stop?.();
assert.equal(styles.size + timers.size + rail.size + modals.size, 0);
assert(!menu("LastSeen"));
assert.equal(Object.keys(plugins).length, 28);
console.log("28 profile, DM, navigation and server plugins passed host fixtures and cleanup checks.");
