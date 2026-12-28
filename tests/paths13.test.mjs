// SPDX-License-Identifier: GPL-3.0-or-later
import { strict as assert } from "node:assert";
import { readFileSync } from "node:fs";
import { createRequire } from "node:module";
import { join, resolve } from "node:path";
import { runInNewContext } from "node:vm";

const base = resolve(process.argv[2]);
const { transformSync } = createRequire(join(base, "package.json"))("esbuild");
const source = process.argv.includes("--source") ? "userplugins" : join(base, "src/userplugins");
const manifest = JSON.parse(readFileSync("catalog/paths13.json", "utf8"));
const decisions = JSON.parse(readFileSync("catalog/paths13.review.json", "utf8"));
for (const [k, [category, reason]] of Object.entries(decisions)) {
    assert(!Object.keys(manifest).some(n => n.toLowerCase() === k));
    assert(["overlap","deferred","unsupported","excluded"].includes(category) && reason.length > 10);
}
assert.equal(Object.keys(manifest).length + Object.keys(decisions).length, 76);

const me = { id: "1", username: "Mine", premiumType: 2 };
let owner = me, allowed = true, position = "c";
const guild = { id: "g", name: "Team", ownerId: "1", profile: { tag: "Test" } };
const guilds = { g: guild, o: { id: "o", name: "Other", ownerId: "2" } };
const channels = {
    c: { id: "c", guild_id: "g", type: 2, position: 0, name: "Voice", parent_id: "root", isNSFW: () => false,
        permissionOverwrites: { r: { type: 0, id: "r", allow: 2n, deny: 0n }, odd: { type: 1, id: "2" } } },
    root: { id: "root", guild_id: "g", type: 4, name: "Group", isNSFW: () => false },
    group: { id: "group", type: 3, ownerId: "1", recipients: ["2"] }
};
const roles = { r: { id: "r", position: 1, name: "Admin", icon: "star", permissions: 1n },
    g: { id: "g", name: "@everyone", permissions: 2n } };
const data = { plugins: {
    NameStyleChanger: { color: "#123456", accent: "#666666", font: "serif", effect: "Plain" },
    CustomBadges: { emoji: "*", title: "Test" }
} };
const alerts = [], links = [], styles = new Set(), calls = [], drafts = [];
const host = {
    UserStore: { getCurrentUser: () => owner, getUser: () => me },
    GuildStore: { getGuilds: () => guilds, getGuild: id => guilds[id] },
    GuildRoleStore: { getRolesSnapshot: () => roles, getSortedRoles: () => Object.values(roles) },
    GuildMemberStore: { getMember: () => ({ roles: ["r"] }) },
    ChannelStore: { getChannel: id => channels[id], getMutableGuildChannelsForGuild: () => ({ c: channels.c, root: channels.root }) },
    SelectedChannelStore: { getChannelId: () => "c", getVoiceChannelId: () => position },
    VoiceStateStore: { getVoiceStateForUser: () => ({ channelId: position }) },
    PermissionStore: { can: () => allowed },
    PermissionsBits: { MANAGE_EVENTS: 1n, VIEW_CHANNEL: 2n, BAN_MEMBERS: 4n },
    RelationshipStore: { isFriend: id => id === "2" },
    PresenceStore: { getStatus: () => "online" }, StreamerModeStore: { enabled: false },
    Menu: { MenuItem: "item", MenuCheckboxItem: "check" },
    React: { useSyncExternalStore: (_, get) => get() },
    closeModal() {}, showToast: msg => alerts.push(msg),
    NavigationRouter: { transitionTo: path => links.push(path) },
    RestAPI: Object.fromEntries(["get","put","del","post","patch"].map(k => [k, value => calls.push({ k, value })]))
};
const imports = {
    "@api/Settings": { Settings: data, definePluginSettings: defs => ({
        store: Object.fromEntries(Object.entries(defs).map(([k,v]) => [k,v.default]))
    }) },
    "@webpack/common": host,
    "@utils/types": Object.assign(p => p, { OptionType: {} }),
    "@api/Notifications": { showNotification: n => alerts.push(n) },
    "@components/Button": { Button: "button" },
    "@utils/discord": { insertTextIntoChatInputBox: text => drafts.push(text) },
    "@utils/web": {},
    "@api/PluginManager": { isPluginEnabled: () => true }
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
        document: dom
    };
    runInNewContext(transformSync(text, { loader: "tsx", format: "cjs", jsxFactory: "h" }).code, context, { filename: file });
    const lib = pieces[name] = context.module.exports;
    const plugin = plugins[name] = lib.default;
    assert.equal(plugin.name, name);
    assert.equal(plugin.description, description);
    assert(!plugin.required && !plugin.enabledByDefault && !plugin.hidden);
    plugin.start?.();
}
const { ClanSwitcher, Looks, BadgeSelector, Balldex, LockGroup, RecentBan, AutoBanMenu, GuildCopier, EventPinner, MessageNitroBadge } = pieces;
assert.equal(ClanSwitcher.choices("te").length, 1);
assert.equal(ClanSwitcher.body("g").identity_guild_id, "g");
assert.equal(ClanSwitcher.body("").identity_enabled, false);
assert.throws(() => ClanSwitcher.body("o"));
const look = Looks.capture(" Work ");
assert.equal(look.label, "Work");
assert(Looks.apply("1", { ...look, color: "#EEEEEE" }));
assert.equal(data.plugins.NameStyleChanger.color, "#EEEEEE");
assert(!Looks.apply("2", look));
assert(!Looks.apply("1", { ...look, color: "red" }));
const [style] = styles;
const icon = "a".repeat(32);
BadgeSelector.toggle("1", icon, "real");
assert(style.textContent.includes(icon));
BadgeSelector.toggle("1", icon, "real");
assert.equal(style.textContent, "");
assert.equal(BadgeSelector.css([{ icon: '"]{color:red}' }]), "");
const spawn = { id: "5", author: { id: "999736048596816014", bot: true }, content: "A wild thing appeared!", channel_id: "c" };
assert.equal(Balldex.inspect({ ...spawn, author: { bot: false } }, "1"), undefined);
assert.equal(Balldex.inspect({ ...spawn, content: "<@1> caught **Earth**!" }, "1"), "Caught · Earth");
plugins.Balldex.flux.MESSAGE_CREATE({ message: spawn });
plugins.Balldex.flux.MESSAGE_CREATE({ message: spawn });
assert.equal(alerts.length, 1);
alerts[0].onClick();
assert.deepEqual(links, ["/channels/g/c/5"]);
const items = [];
plugins.Balldex.contextMenus["textarea-context"](items);
items[0].children[0].action();
assert.equal(drafts[0], "/balls list ");
LockGroup.toggle("group");
channels.group.recipients.push("3");
assert.deepEqual([...LockGroup.unknown("group")], ["3"]);
plugins.LockGroup.flux.MESSAGE_CREATE({ message: { channel_id: "group", type: 1, author: me, mentions: ["3"] } });
assert.equal(LockGroup.unknown("group").length, 0);
channels.group.recipients.push("4");
plugins.LockGroup.flux.MESSAGE_CREATE({ message: { channel_id: "group", type: 1, author: { id: "3" }, mentions: ["4"] } });
assert.deepEqual([...LockGroup.unknown("group")], ["4"]);
plugins.RecentBan.flux.VOICE_STATE_UPDATES({ voiceStates: ["2", "3"].map(userId => ({ channelId:"c", userId })) });
assert.equal(RecentBan.candidates().length, 1);
assert.equal(RecentBan.candidates()[0][0], "3");
position = undefined;
assert.equal(RecentBan.candidates().length, 0);
const first = { id: "1".repeat(17), reason: "a" }, next = { id: "2".repeat(17), reason: "b" };
assert.equal(AutoBanMenu.parse([first,first,next]).length, 2);
assert.throws(() => AutoBanMenu.parse([{ id: "../" }]));
assert.equal(AutoBanMenu.compare([first],[next]).length, 2);
assert.equal(AutoBanMenu.compare([first],[first]).length, 0);
assert(AutoBanMenu.allowed("g","1"));
allowed = false;
assert(!AutoBanMenu.allowed("g","1"));
allowed = true;
const copy = GuildCopier.plan("g");
assert.equal(copy.skipped, 1);
assert.equal(copy.body.channels[1].parent_id, copy.body.channels[0].id);
assert.equal(copy.body.channels[1].permission_overwrites[0].id, copy.body.roles[1].id);
assert.doesNotThrow(() => JSON.stringify(copy));
assert(!GuildCopier.plan("o"));
const event = { id: "event", guild_id:"g", name:"Party", status:1, entity_type:2, channel_id:"c" };
const pin = EventPinner.snapshot(event);
assert(!EventPinner.snapshot({ ...event, recurrence_rule: {} }));
assert(!EventPinner.snapshot({ ...event, status: 2 }));
assert.deepEqual([...EventPinner.delta(pin, EventPinner.snapshot({ ...event, name:"Changed" }))], ["name"]);
plugins.EventPinner.settings.store.pins["1:g"] = [pin];
plugins.EventPinner.flux.GUILD_SCHEDULED_EVENT_DELETE({ guildScheduledEvent: event });
assert(alerts.at(-1).text.includes("pinned"));
assert(MessageNitroBadge.visible("g", "1", false));
assert(!MessageNitroBadge.visible("g", "1", true));
assert(!MessageNitroBadge.visible("g", "2", false));
owner = { id:"2" };
assert(!GuildCopier.plan("g"));
assert(!MessageNitroBadge.visible("g", "2", false));
assert.equal(LockGroup.unknown("group").length, 0);
for (const p of Object.values(plugins)) p.stop?.();
owner = me;
alerts[0].onClick();
assert.equal(links.length, 1);
assert.equal(styles.size, 0);
assert.equal(LockGroup.unknown("group").length, 0);
assert(!MessageNitroBadge.visible("g","1",false));
assert.equal(calls.length, 0);
console.log("10 server, group and appearance plugins passed host fixtures and cleanup checks.");
