import { strict as assert } from "node:assert";
import { readFileSync } from "node:fs";
import { createRequire } from "node:module";
import { join, resolve } from "node:path";
import { runInNewContext } from "node:vm";

const base = resolve(process.argv[2]);
const { transformSync } = createRequire(join(base, "package.json"))("esbuild");
const source = process.argv.includes("--source") ? "userplugins" : join(base, "src/userplugins");
const id = "12345678901234567";
const channel = Object.freeze({ id, guild_id: "g", name: "Team", isNSFW: () => false });
const role = Object.freeze({ id, name: "Support", permissions: 9n });
const originalRole = () => role, originalChannel = () => channel;
const styles = new Set(), classes = new Set(), calls = [];
let allowed = true, modal;
const host = {
    GuildStore: { getGuild: () => ({ id: "g", name: "Team", features: new Set(["COMMUNITY"]), ownerId: "me" }) },
    GuildRoleStore: { getRole: originalRole, emitChange() {}, getSortedRoles: () => [role] },
    EmojiStore: { getGuildEmoji: () => [] }, StickersStore: { getStickersByGuildId: () => [] },
    ChannelStore: { getChannel: originalChannel, emitChange() {}, getMutableGuildChannelsForGuild: () => ({ id: channel }) },
    MessageStore: { getMessages: () => ({ _array: [
        { author: { id: "blocked" }, content: "restricted" },
        { author: { id: "other" }, content: "||spoiler||" }
    ] }) },
    RelationshipStore: { isBlocked: id => id === "blocked" },
    UserGuildSettingsStore: { isMuted: guild => guild === "g" },
    InviteStore: { getInvite: code => code === "abc" ? { guild: { name: "Team" }, approximate_member_count: 1000 } : null },
    UserStore: { getCurrentUser: () => ({ id: "me" }) },
    SelectedChannelStore: { getVoiceChannelId: () => null }, ReadStateStore: { getMentionCount: id => +(id === "ping") },
    PermissionsBits: { VIEW_CHANNEL: 1n }, PermissionStore: { can: () => allowed },
    Menu: { MenuItem: "item" }, closeModal() {}, openModal(render) { modal = render({ onClose() {} }); }, showToast() {},
    RestAPI: { post: value => calls.push(value) }, useState: initial => [initial, () => {}],
    useStateFromStores: (_, read) => read(), useRef: current => ({ current })
};
const mocks = {
    "@api/Settings": { definePluginSettings: defs => ({ use() { return this.store; }, store: Object.fromEntries(Object.entries(defs).map(([k, v]) => [k, v.default])) }) },
    "@api/DataStore": {}, "@api/ChatButtons": {}, "@components/Icons": {}, fflate: {},
    "@utils/types": Object.assign(def => def, { OptionType: {} }),
    "@utils/discord": {}, "@components/Button": { Button: "button" }, "@webpack/common": host,
    "@webpack": { findByPropsLazy: () => ({}), findExportedComponentLazy: () => "icon" }
};
function load(file) {
    const code = readFileSync(join(source, file), "utf8");
    assert.equal(code, readFileSync(join("userplugins", file), "utf8"));
    const context = {
        module: { exports: {} }, require: id => { assert(Object.hasOwn(mocks, id), id); return mocks[id]; },
        h: (type, props, ...children) => ({ type, ...props, children: children.flat() }),
        document: {
            createElement: () => ({ remove() { styles.delete(this); } }),
            head: { append: style => styles.add(style) },
            body: { classList: {
                remove: key => classes.delete(key), contains: key => classes.has(key),
                toggle: key => classes.has(key) ? !classes.delete(key) : !!classes.add(key)
            } }
        }
    };
    runInNewContext(transformSync(code, { loader: "tsx", format: "cjs", jsxFactory: "h" }).code, context, { filename: file });
    return context.module.exports;
}
mocks["./codes"] = mocks["../BetterInvites/codes"] = load("BetterInvites/codes.ts");
mocks["./review"] = mocks["../DuplicateCategory/review"] = load("DuplicateCategory/review.tsx");
mocks["./model"] = load("HideMutedCategories/model.ts");
const plugins = {}, parts = {};
for (const [name, [kind, description]] of Object.entries(JSON.parse(readFileSync("catalog/paths10.json", "utf8")))) {
    parts[name] = load(name + "/index.tsx");
    const plugin = plugins[name] = parts[name].default;
    assert.equal(plugin.name, name);
    assert.equal(plugin.description, description);
    assert(!plugin.enabledByDefault && !plugin.required);
    assert.equal(!!plugin.patches, kind === "Patch");
    plugin.start?.();
}
const invite = plugins.BetterInvites.renderMessageAccessory({ message: { content: "discord.gg/abc <https://discord.com/invite/abc> https://bad.discord.gg/fake" } });
assert.equal(invite.length, 1);
assert.equal(invite[0].type(invite[0]).children[0], "Team");
assert(parts.InviteSizeFilter.large(["abc"]));
assert(!parts.InviteSizeFilter.large(["unknown"]));
const ban = plugins.BetterBanReasons;
ban.settings.store.reasons = " Rule 1 |Rule 1 | other | spam ";
assert.equal(ban.getReasons([{ value: "spam" }]).length, 2);
const discovery = plugins.MoreGuildDiscoveryCategories.patches[0].replacement;
assert.equal("a.DISCOVERY_SIDEBAR_CATEGORIES.slice(1)".replace(new RegExp(discovery.match.source.replaceAll("\\i", "[a-z]")), discovery.replace), "this.getAllCategories()");
const left = plugins.DeadMembers, user = { id: "u" }, message = { author: user, channel_id: id };
left.flux.GUILD_MEMBER_REMOVE({ guildId: "g", user });
assert(left.renderMessageAccessory({ message }));
left.flux.GUILD_MEMBER_ADD({ guildId: "g", user });
assert.equal(left.renderMessageAccessory({ message }), null);
const pack = plugins.Backpack.chatBarButton.render({ isMainChat: true });
pack.type().onClick();
assert(classes.has("hc-packed"));
assert.equal(styles.size, 2);
const icons = plugins.CustomFolderIcons;
icons.settings.store.icons[id] = "https://external.invalid";
const fallback = icons.renderIcon(id, null);
assert.equal(fallback.type(fallback), null);
icons.settings.store.icons[id] = "data:image/png;base64,iVBORw0KGgo=";
assert.equal(fallback.type(fallback).style.width, "85%");
const combined = parts.SavedHub.merge([{ id, text: "saved" }], { [id]: { labels: ["review"] } });
assert.equal(combined.length, 1);
assert.equal(combined[0].text, "saved");
assert.equal(combined[0].labels[0], "review");
parts.EditChannels.save(id, "Local");
parts.EditRoles.save(id, "Helper", "#ff0000");
assert.equal(host.ChannelStore.getChannel(id).name, "Local");
assert.equal(host.GuildRoleStore.getRole("g", id).color, 0xff0000);
assert.equal(role.name, "Support");
assert.equal(channel.name, "Team");
const muted = { isMuted: true, guild: { hideMutedChannels: true } };
const filter = plugins.HideMutedCategories.filterRenderLevel;
assert.equal(filter(4, muted, { id }, {}), 1);
assert.equal(filter(4, muted, { id }, { selectedChannel: { id } }), 4);
assert.equal(filter(4, muted, { id: "ping" }, {}), 4);
const asset = parts.GuildPickerDumper.asset;
assert.equal(asset({ id: ".." }, false), undefined);
assert.equal(asset({ id, name: "../a", animated: true }, false).file, id + "____a.gif");
const category = { type: 4, name: "Help", permissionOverwrites: { r: { id, allow: 42n, deny: 0n } } };
assert.equal(parts.DuplicateCategory.payload(category, "Copy", true).permission_overwrites[0].allow, "42");
assert.equal(parts.DuplicateCategory.payload(category, "Copy", false).permission_overwrites.length, 0);
const menus = [];
plugins.DuplicateCategory.contextMenus["channel-context"](menus, { channel: category });
menus[0].action();
const panel = modal.children[0];
const review = panel.type(panel);
assert.equal(calls.length, 0);
plugins.DuplicateCategory.stop();
await review.children[4].onClick();
assert.equal(calls.length, 0);
assert.equal(parts.RoleDuplication.payload(role, "Copy", false).permissions, "0");
assert.equal(parts.RoleDuplication.payload(role, "Copy", true).permissions, "9");
assert(parts.RoleDuplication.eligible(host.GuildStore.getGuild(), role));
assert(!parts.RoleDuplication.eligible(host.GuildStore.getGuild(), { ...role, managed: true }));
assert.deepEqual([...parts.FolderNotificationSettings.affected(["g", "h"], { muted: true })], ["h"]);
assert.equal(parts.ServerToolkit.inspect("g").Channels.length, 1);
assert.equal(parts.SidebarChat.recent(id).length, 1);
assert.equal(parts.SidebarChat.recent(id)[0].text, "[Spoiler]");
allowed = false;
assert.equal(parts.ServerToolkit.inspect("g").Channels.length, 0);
assert.equal(parts.SidebarChat.recent(id).length, 0);
for (const plugin of Object.values(plugins)) plugin.stop?.();
assert.equal(host.ChannelStore.getChannel, originalChannel);
assert.equal(host.GuildRoleStore.getRole, originalRole);
assert.equal(styles.size + classes.size + calls.length, 0);
console.log("Passed", Object.keys(plugins).length, "paths10 plugin checks with mock stores.");
