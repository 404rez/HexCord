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
        module: { exports: {} }, document, HTMLElement, URL, performance: { now: () => now },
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

let now = 100, activeId = "1", granted = true, blocked = false;
const notices = [], drafts = [], events = [], updates = [];
const channel = { id: "1", guild_id: "g", isPrivate: () => false };
const message = { id: "2", channel_id: "1", content: "@everyone hi <@123>", author: { username: "A", id: "3" } };
const files = ["a","b","c"].map(id => ({ id, filename: id + ".png" }));
Object.assign(common, {
    SelectedChannelStore: { getChannelId: () => activeId },
    ChannelStore: { getChannel: id => id === channel.id ? channel : null },
    MessageStore: { getMessage: (_, id) => id === message.id ? message : null },
    PermissionsBits: { VIEW_CHANNEL: 1, READ_MESSAGE_HISTORY: 2 },
    PermissionStore: { can: () => granted }, RelationshipStore: { isBlocked: () => blocked },
    FluxDispatcher: { dispatch: event => events.push(event) },
    DraftType: { ChannelMessage: 1 },
    UploadAttachmentStore: { getUploads: () => files },
    UploadManager: { setUploads: value => updates.push(value) },
    showToast: ({ text }) => notices.push(text),
    React: { useSyncExternalStore: (_, read) => read() }
});
imports["@api/ChatButtons"] = { ChatBarButton: "button" };
imports["@utils/discord"] = { insertTextIntoChatInputBox: text => drafts.push(text) };
const plugins = registry("catalog/messages09.json");
const { FixFileExtensions: ext, BetterGifLoad: gif, ComposeMode: compose, MessageLinkTooltip: tooltip,
    MessageFetchTimer: timer, RepeatMessage: repeat, ReorderAttachments: reorder } = plugins;

const fixtures = {
    FixFileExtensions: ["async uploadFiles(a){"],
    BetterGifLoad: [
        "GIF_PICKER_QUERY_SUCCESS:width:w,height:h,src:f(i),gifSrc:g(i)",
        "GIF_PICKER_TRENDING_FETCH_SUCCESS:src:f(i.trendingGIFPreview.src)",
        "src:f(i.src),type:a.b.TRENDING_CATEGORY,",
        "this._image.src=f(i.src)",
        "src:f(i),width:w,height:h,",
        "this.handleCanPlay,a.src=b"
    ],
    ComposeMode: ["disableEnterToSubmit:q,"],
    MessageLinkTooltip: [
        '.jsxs)(a.b,{role:"link"',
        "a.b,{className:c()(d.e,f.g)",
        "a.b,{className:c.d,onClick:x"
    ]
};
for (const plugin of Object.values(plugins)) {
    plugin.start?.();
    let index = 0;
    for (const patch of plugin.patches ?? []) {
        assert(patch.find);
        for (const rule of [patch.replacement].flat()) {
            const input = fixtures[plugin.name][index++];
            const re = new RegExp(rule.match.source.replaceAll("\\i", "[a-zA-Z_$][\\w$]*"));
            assert.match(input.replace(re, rule.replace), /\$self\./, plugin.name);
        }
    }
}

for (const [filename, expected] of [["image.JPEG","image.jpg"], ["music.oga","music.ogg"], ["a.mkv","a.mkv"], ["name","name"], [".jpeg",".jpeg"]]) {
    const file = { filename };
    ext.normalize(file);
    assert.equal(file.filename, expected);
}
const url = "https://images-ext-1.discordapp.net/external/xyz/https/example.org/a.gif?x=3";
const reduced = new URL(gif.parseLink(url, [800, 600]));
assert.equal(reduced.searchParams.get("width"), "300");
assert.equal(reduced.searchParams.get("height"), "225");
assert.equal(reduced.searchParams.get("x"), "3");
assert.equal(gif.parseLink("https://example.org/a.gif"), "https://example.org/a.gif");
assert.equal(gif.parseLink("bad"), "bad");
const editor = [];
compose.contextMenus["textarea-context"](editor);
assert(editor[0].checked);
editor[0].action();
assert(!compose.settings.store.multiline);
compose.chatBarButton.render({ isMainChat: true }).onClick();
assert(compose.settings.store.multiline);
const ref = { channel_id: "1", message_id: "2" };
const props = { Component: "a", vcProps: { channelId: "1", messageId: "2", baseMessage: { messageReference: ref }, message: { messageReference: ref } } };
for (const f of [tooltip.MentionTooltip, tooltip.ReplyTooltip, tooltip.ForwardTooltip]) {
    assert.match(f(props).text, /A ·/);
    granted = false;
    assert(!f(props).text);
    granted = true;
    blocked = true;
    assert(!f(props).text);
    blocked = false;
}
timer.flux.CHANNEL_SELECT({ channelId: channel.id });
now = 220;
timer.flux.LOAD_MESSAGES_SUCCESS({ channelId: "other" });
const current = { channel, isMainChat: true };
assert(!timer.chatBarButton.render(current));
timer.flux.LOAD_MESSAGES_SUCCESS({ channelId: channel.id });
assert.match(timer.chatBarButton.render(current).tooltip, /^120 ms/);
timer.stop();
assert(!timer.chatBarButton.render(current));
const menus = [];
reorder.contextMenus["textarea-context"](menus);
const first = menus[0].children[0][0];
first.children[0].action();
assert(!updates.length);
first.children[1].action();
assert.equal(updates[0].uploads.map(f => f.id).join(""), "bac");
assert.equal(files.map(f => f.id).join(""), "abc");
const items = [];
repeat.contextMenus.message(items, { message });
items[0].action();
assert.equal(drafts[0], "@\u200Beveryone hi <@\u200B123>");
assert(!events.length);
repeat.messagePopoverButton.render(message).onClick({ shiftKey: true });
assert.equal(events[0].type, "CREATE_PENDING_REPLY");
assert(!events[0].shouldMention);
activeId = "other";
first.children[1].action();
items[0].action();
assert.equal(drafts.length, 2);
assert.equal(updates.length, 1);
assert.equal(notices.length, 1);
console.log("7 messaging plugins: patch fixtures, attachment ordering, preview controls, drafts and timing passed.");
