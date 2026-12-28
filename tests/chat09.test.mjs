import assert from "node:assert/strict";
import { readFileSync, readdirSync } from "node:fs";
import { createRequire } from "node:module";
import { resolve, join } from "node:path";
import { runInNewContext } from "node:vm";

const base = resolve(process.argv[2]);
const { transformSync } = createRequire(join(base, "package.json"))("esbuild");
const source = process.argv[3] === "--source";
const read = file => readFileSync(file, "utf8").replaceAll("\r\n", "\n");
const common = { Menu: { MenuItem: "item" }, UserStore: { getCurrentUser: () => ({ id: "me" }) } };
const imports = {
    "@api/Settings": {
        definePluginSettings(fields) {
            const store = Object.fromEntries(Object.entries(fields).map(([k, v]) => [k, v.default]));
            return { store, use: () => store, fields };
        }
    },
    "@utils/types": { __esModule: true, default: p => p, OptionType: { BOOLEAN: 1, STRING: 2, NUMBER: 3 } },
    "@webpack/common": common,
    "./style.css?managed": "managed"
};
const document = {};
class HTMLElement {}
function load(path) {
    const local = read(path.replace("hexcord/", "overlay/logic/"));
    const code = source ? local : read(join(base, "src", path));
    assert.equal(code, local);
    const context = {
        module: { exports: {} }, document, HTMLElement, URL,
        create: (_, props, ...children) => ({ ...props, children }),
        require(id) { assert(Object.hasOwn(imports, id), id); return imports[id]; }
    };
    runInNewContext(transformSync(code, { loader: "tsx", format: "cjs", jsxFactory: "create" }).code, context);
    return context.module.exports;
}
function registry(file) {
    const plugins = {};
    for (const [name, [category, description]] of Object.entries(JSON.parse(read(file)))) {
        const path = "userplugins/" + name;
        const p = load(path + "/" + readdirSync(path).find(n => /^index\.tsx?$/.test(n))).default;
        assert.equal(p.name, name);
        assert.equal(p.description, description);
        assert(!p.enabledByDefault && !p.required);
        assert.equal(!!p.patches, category === "Patch");
        plugins[name] = p;
    }
    return plugins;
}

let canReact = true, style;
const sent = [], buttons = new Map();
Object.assign(common, {
    ChannelStore: { getChannel: id => ({ id, guild_id: "1", isPrivate: () => false }) },
    MessageStore: {
        getLastEditableMessage: id => ({ timestamp: Date.now() - Number(id) * 1000 }),
        getMessage: () => ({ author: { id: "me" } })
    },
    SelectedChannelStore: { getVoiceChannelId: () => "voice" },
    PermissionsBits: { ADD_REACTIONS: 1 }, PermissionStore: { can: () => canReact },
    RestAPI: { put: ({ url }) => sent.push(url) }
});
imports["@api/MessagePopover"] = {
    addMessagePopoverButton: (key, render) => buttons.set(key, render),
    removeMessagePopoverButton: key => assert(buttons.delete(key))
};
document.createElement = () => ({ remove() { style = null; } });
document.head = { append(value) { style = value; } };

const plugins = registry("catalog/chat09.json");
const { ReplyPingControl: ping, ShyTyping: shy, SearchFix: fix, ReactionTimestamps: stamps,
    TriggerWarning: warning, BlockKeywords: block, CustomReactionButtons: reactions, HideMessages: hide } = plugins;
const fixtures = {
    ReplyPingControl: ["receiveMessage(m){"],
    ShyTyping: ["TYPING_START_LOCAL:function(e){"],
    SearchFix: ["s.searchResultsQuery=q"],
    ReactionTimestamps: ["Child,{className:a.b,children:user"],
    TriggerWarning: ["function a(x,y){return", "a=(0,b.getOb123456789012345678901234567890);if(c.type"]
};
for (const plugin of Object.values(plugins)) {
    plugin.start?.();
    for (const patch of plugin.patches ?? []) {
        assert(patch.find);
        [patch.replacement].flat().forEach(({ match, replace }, i) => {
            const input = fixtures[plugin.name][i];
            const pattern = new RegExp(match.source.replaceAll("\\i", "[a-zA-Z_$][\\w$]*"));
            assert.match(input.replace(pattern, replace), /\$self\./, plugin.name);
        });
    }
}
const message = { id: "123", channel_id: "456", author: { id: "other" }, message_reference: { channel_id: "456", message_id: "10" }, mentions: [] };
ping.settings.store.replyPingWhitelist = "other";
ping.modifyMentions(message);
ping.modifyMentions(message);
assert.equal(message.mentions.length, 1);
ping.settings.store.replyPingBlacklist = "other";
ping.modifyMentions(message);
assert.equal(message.mentions.length, 0);
assert(shy.shouldStartTyping("voice") && shy.shouldStartTyping("10") && !shy.shouldStartTyping("600"));
for (const offset of [4999, 5000, 5001]) {
    const q = { offset, sort_order: "desc" };
    fix.main(q);
    assert.deepEqual(q, offset > 5000 ? { offset: 0, sort_order: "asc" } : { offset, sort_order: "desc" });
}
const event = { channelId: "456", messageId: "123", userId: "me", emoji: { name: "👍" } };
const row = { ...event, user: { id: "me", username: "A" } };
stamps.flux.MESSAGE_REACTION_ADD({ ...event, optimistic: true });
assert(!stamps.renderReactionName(row));
stamps.flux.MESSAGE_REACTION_ADD(event);
assert(stamps.renderReactionName(row));
stamps.flux.MESSAGE_REACTION_REMOVE(event);
assert(!stamps.renderReactionName(row));
stamps.flux.MESSAGE_REACTION_ADD(event);
warning.settings.store.spoilerFilenames = "Flash";
warning.settings.store.spoilerLinks = "FLASH";
assert.equal(warning.shouldSpoiler("flash.gif"), "spoiler");
assert(!warning.spoilerLink("", "flash", "image"));
assert.equal(warning.spoilerLink("", "flash", "gifv"), "spoiler");
assert.equal(warning.spoilerLink("original", "safe", "gifv"), "original");
block.settings.store.words = "red,цвет,c++";
const match = value => block.renderMessageAccessory({ message: value });
assert(!match({ content: "credit" }));
assert(match({ content: "ЦВЕТ" }));
assert(match({ embeds: [{ rawTitle: "c++" }] }));
assert(read("userplugins/BlockKeywords/style.css").includes("hc-keyword-hidden"));
const menus = [];
hide.contextMenus.message(menus, { message });
menus[0].action();
assert.match(style.textContent, /#chat-messages-456-123/);
hide.contextMenus["user-context"](menus, { channel: { isDM: () => true, id: "123" } });
menus[1].action();
assert.match(style.textContent, /@me\/123/);
menus.at(-1).action();
assert.equal(style.textContent, "");
assert.equal(buttons.size, 2);
reactions.settings.store.shortcuts = "invalid|👍=Thumb|👍|<:wave:123456789012345678>=Hey";
reactions.settings.fields.shortcuts.onChange();
assert.equal(buttons.size, 2);
const custom = [...buttons.values()][1];
canReact = false;
assert(!custom(message));
canReact = true;
const action = custom(message);
assert.equal(action.label, "Hey");
assert.equal(sent.length, 0);
await action.onClick();
assert.deepEqual(sent, ["/channels/456/messages/123/reactions/wave%3A123456789012345678/@me"]);
for (const plugin of Object.values(plugins)) plugin.stop?.();
await action.onClick();
assert.equal(sent.length, 1);
assert(!style && !buttons.size && !stamps.renderReactionName(row));
console.log("8 chat plugins: patch fixtures, privacy controls, reaction permission and cleanup checks passed.");
