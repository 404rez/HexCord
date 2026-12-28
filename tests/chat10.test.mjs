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
        module: { exports: {} }, document, HTMLElement, Element: HTMLElement, Node: { TEXT_NODE: 3 }, File, URL, AbortController, AbortSignal, performance: { now: () => now }, fetch: lookup, setTimeout: schedule, clearTimeout: cancel, AudioContext,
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

let now = 100, requests = [], timer, audioClosed = false, impactCount = 0;
const channel = { id: "123", guild_id: "456", isDM: () => true };
const activity = { type: 2, assets: { large_image: "spotify:" + "a".repeat(40) }, details: "Track", state: "Artist" };
const inserts = [], results = [], actions = [], alerts = [];
const author = { id: "20", publicFlags: 1 << 9 };
const message = { author, id: "12", type: 0, timestamp: new Date(), content: "🗿" };
const other = { ...message, id: "11", author: { id: "me" } };
const history = { _array: [other, message] };
function element(tag, props, ...children) {
    return typeof tag === "function" ? tag({ ...props, children }) : { tag, ...props, children };
}
function schedule(fn) { timer = fn; return 42; }
function cancel(id) { if (id === 42) timer = null; }
async function lookup(url, options) {
    if (url.endsWith(".dic")) {
        assert.match(url, /mwittrien\.github\.io.*en\.dic/);
        return { ok: true, headers: { get: () => 25 }, text: async () => "receive hello test" };
    }
    requests.push({ url, options });
    return { ok: true, json: async () => [{ meanings: [{ partOfSpeech: "noun", definitions: [{ definition: "example" }] }] }] };
}
class AudioContext {
    createGain() { return { gain: { setValueAtTime() {}, linearRampToValueAtTime() {} }, connect() {} }; }
    createOscillator() {
        return { frequency: { setValueAtTime() {}, exponentialRampToValueAtTime() {} }, connect: g => g,
            start() { impactCount++; }, stop() {} };
    }
    close() { audioClosed = true; }
}
document.hasFocus = () => true;
imports["@api/Commands"] = {
    ApplicationCommandInputType: { BUILT_IN: 1 }, RequiredMessageOption: {},
    findOption: (opts, key, fallback) => opts[key] ?? fallback,
    sendBotMessage: (_, data) => results.push(data.content)
};
imports["@api/ChatButtons"] = { ChatBarButton: "button" };
imports["@utils/discord"] = { insertTextIntoChatInputBox: data => inserts.push(data) };
imports["@vencord/discord-types/enums"] = { ActivityType: { LISTENING: 2 } };
Object.assign(common, {
    UserStore: { getCurrentUser: () => other.author, getUser: () => author },
    MessageStore: { getMessages: () => history, getMessage: () => other },
    PresenceStore: { getActivities: () => [activity] }, React: { createElement: element },
    useStateFromStores: (_, read) => read(),
    RelationshipStore: { isBlocked: () => false, isFriend: () => false },
    SelectedChannelStore: { getChannelId: () => channel.id },
    PermissionStore: { can: () => true }, PermissionsBits: { ADD_REACTIONS: 1 },
    RestAPI: { put: ({ url }) => actions.push(url) },
    showToast: ({ text }) => alerts.push(text)
});
const subscribed = new Map(), uploads = [], previews = [];
let modal, attachmentText = "Hello, world.";
const target = Object.assign(new HTMLElement(), { closest: () => target });
document.addEventListener = (name, fn) => subscribed.set(name, fn);
document.removeEventListener = (name, fn) => { assert.equal(subscribed.get(name), fn); subscribed.delete(name); };
document.caretRangeFromPoint = () => ({ startContainer: { nodeType: 3, textContent: "recieve" }, startOffset: 3 });
document.createRange = () => ({ setStart() {}, setEnd() {} });
imports["@api/DataStore"] = { get: async () => ({}), set: async () => undefined };
imports["@api/ContextMenu"] = { findGroupChildrenByChildId: () => undefined };
Object.assign(common, {
    DraftType: { ChannelMessage: 1 },
    DraftStore: { getDraft: () => attachmentText },
    ChannelStore: { getChannel: () => channel },
    UploadHandler: { promptToUpload: async ([file]) => uploads.push(file) },
    Constants: { Endpoints: { UNFURL_EMBED_URLS: "/preview" } },
    Modal: "dialog",
    openModal(render) { modal = render({}); return "embed"; },
    closeModal(key) { assert.equal(key, "embed"); modal = null; }
});
common.RestAPI.post = async ({ body }) => {
    previews.push(body.urls[0]);
    return { body: { embeds: [{ title: "Test", description: "Local preview", image: { proxy_url: "https://unsafe.invalid" } }] } };
};
const plugins = registry("catalog/chat10.json");
const commands = new Map();
for (const plugin of Object.values(plugins)) {
    plugin.start?.();
    for (const command of plugin.commands ?? []) {
        assert(!commands.has(command.name));
        commands.set(command.name, command);
    }
}
assert.equal(commands.size, 9);
const run = (name, value) => commands.get(name).execute({ message: value }, { channel });
const { AtSomeone, Ingtoninator, MessageListeningCover, ShowBadgesInChat, Streaks, ReactionTracker, Moyai, TeX } = plugins;
await run("define", "two words");
assert(!requests.length);
await run("define", "test");
assert.equal(requests[0].url, "https://api.dictionaryapi.dev/api/v2/entries/en/test");
assert.equal(requests[0].options.credentials, "omit");
assert.match(results.pop(), /noun.*example/);
run("choose", "one, two");
assert.match(results.pop(), /^(one|two)$/);
run("flipcoin");
assert.match(results.pop(), /Heads|Tails/);
run("rolldice", "1");
assert.equal(results.pop(), "1");
run("randomnumber", "8 8");
assert.equal(results.pop(), "8");
run("ask", "yes?");
assert(results.pop());
assert.match(run("freakytransform", "Az").content, /^𝓐𝔃/);
const draft = { content: "running" };
Ingtoninator.onBeforeMessageSend("", draft);
assert.equal(draft.content, "runnington");
Ingtoninator.chatBarButton.render({ isMainChat: true }).onClick();
draft.content = "test";
Ingtoninator.onBeforeMessageSend("", draft);
assert.equal(draft.content, "test");
const button = AtSomeone.chatBarButton.render({ isMainChat: true, channel });
button.onClick();
assert.deepEqual(inserts, ["<@20> "]);
AtSomeone.settings.store.friendsOnly = true;
button.onClick();
assert.equal(inserts.length, 1);
assert.match(MessageListeningCover.renderMessageDecoration({ message }).src, /i\.scdn\.co/);
activity.assets.large_image = "https://untrusted.invalid/asset";
assert(!MessageListeningCover.renderMessageDecoration({ message }));
assert.equal(ShowBadgesInChat.renderMessageDecoration({ message }).children[0][0].title, "Early Supporter");
assert.equal(Streaks.renderMessageDecoration({ message, channel }).children[0], 1);
const yesterday = new Date();
yesterday.setDate(yesterday.getDate() - 1);
history._array.unshift({ ...message, timestamp: yesterday }, { ...other, timestamp: yesterday });
assert.equal(Streaks.renderMessageDecoration({ message, channel }).children[0], 2);
await run("plus", "++👍");
assert.equal(actions[0], "/channels/123/messages/11/reactions/%F0%9F%91%8D/@me");
await run("plus", "+++aa");
history.hasMoreAfter = true;
await run("plus", "+👍");
assert.equal(actions.length, 1);
const event = { channelId: channel.id, messageId: other.id, userId: author.id, emoji: { name: "🗿" } };
ReactionTracker.settings.store.alerts = true;
ReactionTracker.flux.MESSAGE_REACTION_ADD(event);
ReactionTracker.flux.MESSAGE_REACTION_ADD(event);
run("reactionstats");
assert.equal(results.pop(), "🗿 × 1");
ReactionTracker.flux.MESSAGE_REACTION_REMOVE(event);
run("reactionstats");
assert.match(results.pop(), /No matching/);
ReactionTracker.flux.MESSAGE_REACTION_ADD(event);
Moyai.flux.MESSAGE_CREATE({ channelId: "different", message });
assert.equal(impactCount, 0);
Moyai.flux.MESSAGE_CREATE({ channelId: channel.id, message });
Moyai.flux.MESSAGE_REACTION_ADD(event);
assert.equal(impactCount, 1);
const render = content => TeX.renderMessageAccessory({ message: { content } });
assert.match(JSON.stringify(render("\x60$\\frac{x^2}{\\sqrt{y}}$\x60")), /mfrac.*msup.*msqrt/);
assert(!render("\x60$\\html{bad}$\x60"));
assert(!render("||\x60$secret$\x60||"));
assert(!render("\x60$" + "{".repeat(70) + "$\x60"));
await new Promise(resolve => setImmediate(resolve));
const { SpellCheck, SelfForward, ShowMessageEmbeds, ChatButtonsPlus, LongMsgTxt } = plugins;
subscribed.get("contextmenu")({ target, clientX: 1, clientY: 2 });
const spelling = [];
SpellCheck.contextMenus["textarea-context"](spelling);
assert.match(JSON.stringify(spelling), /receive/);
assert.equal(subscribed.size, 2);
const rule = SelfForward.patches[0].replacement[0];
assert.equal("exclude:[x.id]".replace(new RegExp(rule.match.source.replaceAll("\\i", "\\w+")), rule.replace), "exclude:[]");
const menu = [];
ShowMessageEmbeds.contextMenus.message(menu, { message, itemHref: "file:///test" });
assert(!menu.length);
ShowMessageEmbeds.contextMenus.message(menu, { message, itemHref: "https://example.com/abc" });
assert(!previews.length);
await menu[0].action();
assert.equal(previews.length, 1);
assert.equal(modal.title, "example.com");
assert(!JSON.stringify(modal).includes("unsafe.invalid"));
ChatButtonsPlus.settings.store.buttons = "OK=Done|X=One=two";
const shortcuts = ChatButtonsPlus.chatBarButton.render({ channel, isMainChat: true });
shortcuts.children[0][1].onClick();
assert.equal(inserts.at(-1), "One=two ");
const attachments = [];
LongMsgTxt.contextMenus["textarea-context"](attachments);
await attachments[0].action();
assert.equal(await uploads[0].text(), attachmentText);
assert.equal(uploads[0].name, "message.txt");
attachmentText = "Changed.";
await attachments[0].action();
assert.equal(uploads.length, 1);
for (const plugin of Object.values(plugins)) plugin.stop?.();
assert(!subscribed.size && !modal);
assert(!timer && audioClosed);
console.log("17 chat integrations and 9 commands passed: host doubles, local TeX, draft controls, decoration rendering, reactions and cleanup.");
