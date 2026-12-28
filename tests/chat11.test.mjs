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
            const store = Object.fromEntries(Object.entries(fields).map(([k, v]) => [k, v.default ?? v.options?.find(o => o.default)?.value]));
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
        module: { exports: {} }, document, window, File, URL, URLSearchParams, AbortController, AbortSignal, Date, fetch: lookup, setTimeout: schedule, clearTimeout: cancel,
        create: element, React: { Fragment: "fragment" },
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

let selected = "", copied = "", opened, inserted, file, style, alert, report, timer, request;
const listeners = new Map(), channel = { id: "123", guild_id: "g", name: "test", rateLimitPerUser: 2 };
const author = { id: "20", username: "test-user" };
const message = { author, id: "1", channel_id: channel.id, timestamp: new Date(), state: "SENT", content: "Hi", attachments: [] };
const favorites = { emojis: ["cat", "dog"] };
const window = {
    addEventListener: (key, fn) => listeners.set(key, fn),
    removeEventListener: (key, fn) => { assert.equal(listeners.get(key), fn); listeners.delete(key); },
    getSelection: () => selected,
    open: url => opened = url
};
document.createElement = () => ({ remove() { style = undefined; } });
document.head = { appendChild: node => style = node };
const schedule = fn => timer = fn;
const cancel = fn => { if (fn === timer) timer = null; };
function element(type, props, ...children) { return { type, ...props, children: children.flat() }; }
async function lookup(url, options) {
    request = options;
    assert.equal(options.credentials, "omit");
    return { ok: true, text: async () => "fake.test\n", json: async () => ({ sentences: [{ trans: new URL(url).searchParams.get("tl") }] }) };
}
Object.assign(common.UserStore, { getUsers: () => ({ other: author }), getUser: () => author });
Object.assign(common, {
    showToast() {}, ChannelStore: { getChannel: () => channel, getDMFromUserId: () => channel.id },
    SelectedChannelStore: { getChannelId: () => channel.id },
    DraftType: {}, DraftStore: { getDraft: () => "draft" },
    RelationshipStore: { isFriend: id => id === author.id },
    MessageStore: { getMessages: () => ({ _array: [message, { ...message, state: "FAILED" }] }) },
    UserSettingsActionCreators: { FrecencyUserSettingsActionCreators: {
        getCurrentValue: () => ({ favoriteEmojis: favorites }),
        updateAsync: (_key, fn) => fn(favorites)
    } },
    useState: initial => [typeof initial === "function" ? initial() : initial, () => {}],
    useEffect: () => {}, Alerts: { show: data => alert = data }
});
Object.assign(imports, {
    "@api/Commands": {
        ApplicationCommandInputType: { BUILT_IN: 1 }, ApplicationCommandOptionType: {}, RequiredMessageOption: { name: "message" },
        findOption: (opts, key, fallback) => opts[key] ?? fallback,
        sendBotMessage: (_id, data) => report = data.content
    },
    "@api/ChatButtons": { ChatBarButton: "button" },
    "@utils/discord": { insertTextIntoChatInputBox: value => inserted = value },
    "@utils/clipboard": { copyToClipboard: value => copied = value },
    "@utils/web": { saveFile: value => file = value },
    "../../plugins/translate/utils": { translate: async () => ({ text: "Hello, 5.2." }) }
});

let preview, reaction;
imports["@webpack"] = { findByPropsLazy: () => ({
    startEditMessage(...args) { preview = args; }, isEditingAny: () => false
}) };
const myMessage = { ...message, content: "Hi hi", author: { id: "me" } };
common.MessageStore.getLastEditableMessage = () => myMessage;
common.MessageStore.getLastMessage = () => message;
common.PendingReplyStore = { getPendingReply: () => undefined };
common.useStateFromStores = (_, fn) => fn();
common.RestAPI = { put: ({ url }) => reaction = url };
common.PermissionsBits = {};
common.PermissionStore = { can: () => true };
channel.isDM = () => true;

const p = registry("catalog/chat11.json");
const commands = new Map();
for (const plugin of Object.values(p)) {
    plugin.start?.();
    for (const command of plugin.commands ?? []) {
        assert(!commands.has(command.name));
        commands.set(command.name, command);
    }
}
const run = (name, args) => commands.get(name).execute(args, { channel });
const menu = (plugin, key = "textarea-context") => {
    const items = [];
    p[plugin].contextMenus[key](items, { message, channel });
    return items[0];
};
const render = (plugin, content) => p[plugin].renderMessageAccessory({ message: { ...message, content } });

assert(!p.BetterForwards.shouldTransition(true));
listeners.get("keydown")({ shiftKey: true });
assert(p.BetterForwards.shouldTransition(true));
assert(!p.BetterForwards.shouldTransition(false));
listeners.get("blur")();
assert(!p.BetterForwards.shouldTransition(true));
selected = "short";
assert(!menu("FastPing"));
selected = "12345678901234567";
menu("FastPing").action();
assert.equal(inserted, "<@12345678901234567> ");
selected = "test";
menu("UniversalMention").children[0].action();
assert.equal(inserted, "<@20> ");
selected = "i'm here. i can't";
menu("PolishWording").action();
assert.equal(copied, "I am here. I cannot.");
const mass = "<@1> <@2> <@3> https://";
assert(!render("AntiHackSpam", mass + "discord.com"));
assert(render("AntiHackSpam", mass + "discord.com.fake.test"));
assert(!render("AutoLanguageBlock", "please please please"));
assert(render("AutoLanguageBlock", "please hello everyone"));
assert(p.RobloxFilter.onBeforeMessageSend("", { content: "give me your password" }).cancel);
p.RobloxFilter.settings.store.mask = true;
const edit = { content: "a@test.invalid" };
p.RobloxFilter.onBeforeMessageEdit("", "", edit);
assert.match(edit.content, /^#+$/);
for (const [plugin, input, pattern] of [["GoodPerson", "idiot", /genius/], ["ChatGPTWriting", "happy", /😄/]]) {
    const item = p[plugin], msg = { content: input };
    item.onBeforeMessageSend("", msg);
    assert.equal(msg.content, input);
    item.chatBarButton.render({ isMainChat: true }).onClick();
    item.onBeforeMessageSend("", msg);
    assert.match(msg.content, pattern);
    const link = { content: "https://example.test/" + input };
    item.onBeforeMessageSend("", link);
    assert(link.content.endsWith(input));
}

await run("studio", { message: "hello Jim" });
assert.equal(copied, "Hello Jim!");
await run("embedfield", { title: "Test", fields: "a:b:c" });
assert.equal(JSON.parse(copied).embeds[0].fields[0].value, "b:c");
await run("embedbuild", { title: "Sample", color: "ff0022" });
assert.equal(JSON.parse(copied).embeds[0].color, 0xff0022);
await run("websearch", { message: "a&b" });
assert.equal(opened, "https://duckduckgo.com/?q=a%26b");
await run("exportloadedmessages", {});
assert.equal(JSON.parse(await file.text()).count, 1);
const scamRequest = request;
const warning = render("ScamLinkDetector", "https://abc.fake.test");
assert(warning.type(warning));
assert(!render("ScamLinkDetector", "no link"));
assert(style.textContent.includes("prefers-reduced-motion"));
await p.DragFavoriteEmotes.settingsAboutComponent().children[1].children[2].onClick();
assert.deepEqual(favorites.emojis, ["dog", "cat"]);
p.TypingFriends.flux.TYPING_START({ channelId: channel.id, userId: author.id });
const indicator = p.TypingFriends.chatBarButton.render({ isMainChat: true });
assert.match(indicator.type().title, /test-user/);
timer();
assert(!indicator.type());
p.TypingFriends.flux.TYPING_START({ channelId: channel.id, userId: author.id });
await menu("NativeTranslate", "message").action();
assert.equal(copied, "hello 5.2");
await menu("SurfaceTranslate", "channel-context").action();
assert(alert.body.children.includes("Hello, 5.2."));
await run("whisperchain", { message: "hi" });
assert(report.includes("\nen\n"));
menu("SlowmodeQueue").children[0].action();
menu("SlowmodeQueue").children[1].action();
assert.equal(inserted, "draft");


await run("substitute", { message: "s/hi/Hey/ig" });
assert.deepEqual(preview, [channel.id, myMessage.id, "Hey Hey"]);
preview = undefined;
await run("substitute", { message: "s/hi hi//i" });
assert(!preview);
assert(!menu("MessageBurst"));
common.MessageStore.getMessages = () => ({ _array: [myMessage] });
myMessage.timestamp = new Date();
menu("MessageBurst").action();
assert.deepEqual(preview, [channel.id, myMessage.id, "Hi hi\ndraft"]);
assert(p.Boo.renderMessageDecoration({ message }));
assert(!p.Boo.renderMessageDecoration({ message: myMessage }));
assert(!render("AutoReplyContent", "something else"));
render("AutoReplyContent", "Are you there?").children[0].onClick();
assert.equal(inserted, "Yes, test-user!");
assert(!render("UserReact", "no trigger"));
const btn = render("UserReact", "Congrats!").children[0];
assert(!reaction);
await btn.onClick({ currentTarget: btn });
assert.equal(reaction, "/channels/123/messages/1/reactions/%F0%9F%8E%89/@me");
assert.equal(btn.disabled, false);
common.DraftStore.getDraft = () => "";
menu("MiniGames").action();
assert.equal(inserted, "Tic-tac-toe • start");
const board = render("MiniGames", inserted);
board.children[1].children[3].onClick();
assert.equal(inserted, "Tic-tac-toe • 4");
assert(!render("MiniGames", "Tic-tac-toe • 444"));
assert.equal(render("MiniGames", "Tic-tac-toe • 14253").children[0].children[0], "X wins");
menu("LocalMessageEditor", "message").action();
const rewrite = () => render("LocalMessageEditor", "Hi").children[1];
rewrite().onChange({ currentTarget: { value: "Hello" } });
assert.equal(rewrite().value, "Hello");
assert.equal(message.content, "Hi");
menu("LocalMessageEditor", "message").action();
assert(!render("LocalMessageEditor", "Hi"));

for (const plugin of Object.values(p)) plugin.stop?.();
assert(!style && !listeners.size && !timer && scamRequest.signal.aborted);
assert(!menu("SlowmodeQueue"));
console.log("Chat 1.1 behavior and lifecycle checks passed for", Object.keys(p).length, "plugins and", commands.size, "commands.");
