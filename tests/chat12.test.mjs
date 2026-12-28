import assert from "node:assert/strict";
import { readFileSync, readdirSync } from "node:fs";
import { createRequire } from "node:module";
import { resolve, join } from "node:path";
import { runInNewContext } from "node:vm";

const base = resolve(process.argv[2]);
const { transformSync } = createRequire(join(base, "package.json"))("esbuild");
const source = process.argv[3] === "--source";
const read = file => readFileSync(file, "utf8").replaceAll("\r\n", "\n");
const common = { Menu: { MenuItem: "item" }, UserStore: { getCurrentUser: () => ({ id: "me", username: "Sam" }) } };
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

function load(path) {
    const local = read(path.replace("hexcord/", "overlay/logic/"));
    const code = source ? local : read(join(base, "src", path));
    assert.equal(code, local);
    const context = {
        module: { exports: {} }, document, window, File, URL, URLSearchParams, AbortController, AbortSignal, Date: FakeDate, fetch: lookup, setTimeout: schedule, clearTimeout: cancel, navigator: { userAgent: 'Windows NT; device-SENSITIVE; Electron/1' }, MutationObserver, Attr, Element: class {}, Node: { TEXT_NODE: 3 },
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

import { createServer } from "node:http";
import { once } from "node:events";
import { setTimeout as wait } from "node:timers/promises";

function element(type, props, ...children) { return { type, ...props, children: children.flat() }; }
let clock = Date.now(), insert, report;
const timers = new Map();
class FakeDate extends Date {
    static now() { return clock; }
}
const schedule = (fn, delay) => { timers.set(fn, delay); return fn; };
const cancel = fn => timers.delete(fn);
let file, modal, active, navigated, observer, opened, deleted, reaction;
let selected = "321";
const window = {}, handlers = {}, searches = {};
class Attr { nodeValue = "Search plugins"; ownerElement = { isConnected: true }; }
const attr = new Attr(), text = { nodeValue: "Compact view", nodeType: 3, isConnected: true };
const document = {
    addEventListener(type, fn) { handlers[type] = fn; },
    removeEventListener(type, fn) { assert.equal(handlers[type], fn); delete handlers[type]; },
    querySelectorAll: () => [{ childNodes: [text], getAttributeNode: key => key === "aria-label" ? attr : undefined }]
};
class MutationObserver {
    observe() { observer = true; }
    disconnect() { observer = false; }
}
const channel = { id: selected, guild_id: "77", name: "test" };
const message = { id: "123", channel_id: selected, author: { id: "22", username: "A" },
    content: "=1+1", state: "SENT", timestamp: new Date(), attachments: [{ filename: "image.jpg", url: "private" }] };
const mine = { ...message, id: "456", author: { id: "me", username: "me" }, content: "mine" };
const all = [message, mine];
const plugin = { name: "Test", settings: { def: { toggleChat: { description: "Activity and chats" }, hidden: { hidden: true, description: "Activity" } } } };
Object.assign(common, {
    ChannelStore: { getChannel: () => channel },
    MessageStore: { getMessages: () => ({ _array: all }), getMessage: (_, id) => all.find(m => m.id === id) },
    DraftStore: { getDraft: () => "sample" }, DraftType: {}, SelectedChannelStore: { getChannelId: () => selected },
    PermissionStore: { can: () => true }, PermissionsBits: {}, EmojiStore: { getGuildEmoji: () => [{ name: "husk", id: "12345678901234567" }] },
    showToast() {}, Modal: "modal", TextInput: "input",
    openModal(fn, opts) { modal = fn({}); if (typeof modal.type === "function") modal = modal.type(modal); active = opts?.modalKey ?? "confirm"; return active; },
    closeModal(key) { if (key === active) active = undefined; },
    useState: initial => [initial, () => {}], useEffect: () => {},
    RestAPI: { del: ({ url }) => deleted = url, put: ({ url }) => reaction = url },
    NavigationRouter: { transitionTo: path => navigated = path }
});
Object.assign(imports, {
    "@api/Commands": {
        ApplicationCommandInputType: { BUILT_IN: 1 }, ApplicationCommandOptionType: { STRING: 3 },
        RequiredMessageOption: { name: "message" },
        findOption: (args, name, fallback) => args[name] ?? fallback,
        sendBotMessage: (_id, data) => report = data.content
    },
    "@api/ChatButtons": { ChatBarButton: "chatbutton" },
    "@utils/discord": { insertTextIntoChatInputBox: value => insert = value },
    "@webpack": { cache: { mock: { exports: { "++F+ha": "hello", bbbaaa: "a", abcdef: "b", EEEEEE: "c", AaAaaA: ["d"] } } } },
    "@api/PluginManager": { plugins: { Test: plugin }, isPluginEnabled: () => false },
    "@components/settings": { openPluginModal: p => opened = p },
    "@components/Button": { Button: "button" },
    "@components/ConfirmModal": { ConfirmModal: "confirm" },
    "@utils/web": { saveFile: value => file = value },
    "@utils/clipboard": { copyToClipboard() {} },
    "../CommandPalette/search": { searchDialog: (_title, letter, _hint, fn) => ({
        start() { searches[letter] = fn; }, stop() { delete searches[letter]; }
    }) }
});
imports["./keys"] = load("userplugins/DiscordArabicizer/keys.ts");
assert.equal(imports["./keys"].arabicKeys.length, 26328 * 6);
imports["./local"] = imports["../TestCordAI/local"] = load("userplugins/TestCordAI/local.tsx");

const requests = [];
// Redirect only the fixture transport to a random loopback port. No Discord,
// external network requests or real model installation are used by this test.
async function lookup(url, options) {
    assert.equal(url, "http://127.0.0.1:11434/api/chat");
    assert.equal(options.credentials, "omit");
    assert.equal(options.redirect, "error");
    return fetch("http://127.0.0.1:" + server.address().port + "/api/chat", options);
}
const server = createServer(async (req, res) => {
    assert.equal(req.method, "POST");
    assert.equal(req.url, "/api/chat");
    let body = "";
    for await (const part of req) body += part;
    const payload = JSON.parse(body);
    requests.push(payload);
    if (payload.model === "missing") res.statusCode = 404;
    res.end(JSON.stringify({ message: { content: "sample result" } }));
});

const p = registry("catalog/chat12.json");
const menu = (name, m = message, key = "message") => {
    const children = [];
    p[name].contextMenus[key](children, { message: m, channel });
    return children[0];
};
const render = (name, content) => p[name].renderMessageAccessory({ message: { ...message, content } });
for (const item of Object.values(p)) item.start?.();

assert.equal(text.nodeValue, "Vista compacta");
assert.equal(attr.nodeValue, "Buscar plugins");
assert(observer);
assert.equal(searches.K("activity").length, 1);
searches.K("toggle chat")[0].run();
assert.equal(opened, plugin);
p.SendTrail.flux.MESSAGE_CREATE({ message: mine });
assert.equal(searches.T("mine").length, 1);
searches.T("mine")[0].run();
assert.equal(navigated, "/channels/77/321/456");
p.SendTrail.flux.MESSAGE_DELETE({ id: mine.id });
assert.equal(searches.T("").length, 0);
menu("ExportMessages").action();
assert((await file.text()).includes("image.jpg"));
assert(!(await file.text()).includes("private"));
menu("ExporterEnhanced").children[0].action();
menu("ExporterEnhanced", mine).children[0].action();
menu("ExporterEnhanced").children.find(i => i.id.endsWith("csv")).action();
assert((await file.text()).includes("\"'=1+1\""));
assert((await file.text()).includes("mine"));
mine.content="<script>alert(1)</script>&";
menu("ExporterEnhanced").children.find(i => i.id.endsWith("html")).action();
assert((await file.text()).includes("&lt;script&gt;alert(1)&lt;/script&gt;&amp;"));
assert(!(await file.text()).includes("<script>"));
menu("ExporterEnhanced").children.find(i => i.id.endsWith("json")).action();
assert.deepEqual(JSON.parse(await file.text()).map(m=>m.content),[message.content,mine.content]);
mine.content="mine";
p.ExporterEnhanced.flux.CHANNEL_SELECT({});
assert(!menu("ExporterEnhanced").children.some(i => i?.id?.endsWith("csv")));
const hotkey = { altKey: true, key: "Delete", preventDefault() {} };
handlers.keydown(hotkey);
assert.equal(modal.type, "confirm");
assert(!deleted);
selected = "different";
await modal.onConfirm();
assert(!deleted);
selected = channel.id;
await modal.onConfirm();
assert.equal(deleted, "/channels/321/messages/456");
modal.onCloseCallback();
await p.Husk.messagePopoverButton.render(message).onClick();
assert(reaction.endsWith("husk%3A12345678901234567/@me"));
const fix = content => {
    const m = { content };
    p.OpSec.onBeforeMessageSend("", m);
    return m.content;
};
assert.equal(fix("Teh calender"), "The calendar");
assert.equal(fix("https://teh.xyz"), "https://teh.xyz");
p.OpSec.settings.store.italian = true;
assert.equal(fix("perche lunedi"), "perché lunedì");
assert.equal(render("AntiBadWords", "A stupid idea").children[0], "A ###### idea");
assert(!render("AntiBadWords", "||stupid||"));
p.WordBomb.toolboxActions["WordBomb practice"]();
const words = () => load("userplugins/WordBomb/index.tsx").candidates("cat");
assert(words().every(word => word.includes("cat")));
assert(words().length);
assert(modal.children[2].children.length);
p.DiscordArabicizer.toolboxActions["Save Arabic coverage report"]();
const coverage = JSON.parse(await file.text());
assert.equal(coverage.keys, 5);
assert(coverage.covered >= 1);
assert(!(await file.text()).includes("hello"));

function transform(plugin, content, id = selected) {
    const m = { content };
    p[plugin].onBeforeMessageSend(id, m);
    return m.content;
}
const uname = p.SentFromMyUname.settings.store;
assert.equal(transform("SentFromMyUname", "test"), "test");
uname.channels = "321,100";
uname.client = true;
assert.equal(transform("SentFromMyUname", "test", "32"), "test");
assert.equal(transform("SentFromMyUname", "nouname test"), "test");
assert.equal(transform("SentFromMyUname", "test"), "test\n-# Sent from my Windows PC · desktop");

const kitten = p.SillyKitten;
kitten.settings.store.chance = 0;
kitten.settings.store.force = false;
assert.equal(transform("SillyKitten", "my cat"), "my cat");
kitten.chatBarButton.render({ isMainChat: true, channel }).onClick();
assert.equal(transform("SillyKitten", "my cat"), "my nyan~");
assert.equal(transform("SillyKitten", "<@123> cat"), "<@123> cat");
kitten.flux.CHANNEL_SELECT({ channelId: "456" });
assert.equal(transform("SillyKitten", "my cat"), "my cat");

const js = p.JSTextReplace.settings.store;
js.condition = "hi";
js.rules = "say=_.match.toUpperCase()|#here=_.channel.name|who=_.member.username.slice(0, 2)|bad=_.match.constructor()";
assert.equal(transform("JSTextReplace", "say"), "say");
assert.equal(transform("JSTextReplace", "hi say #here who bad"), "hi SAY test Sa bad");

const quick = () => menu("QuickMessages", message, "channel-attach");
quick().children[0].action();
quick().children[1].children[0].action();
assert.equal(insert, "sample ");
p.QuickMessages.flux.LOGOUT();
assert.equal(quick().children[0].disabled, false);
insert = "";
const scheduled = () => menu("MessageScheduler", message, "textarea-context");
const enqueue = when => p.MessageScheduler.commands[0].execute({ message: "Later", when }, { channel });
assert.equal(p.MessageScheduler.commands[0].name, "scheduledraft");
enqueue("30mXXXX");
assert.match(report, /seven days/);
assert(!scheduled());
enqueue("1h30m");
assert.equal([...timers.values()][0], 5400000);
assert(scheduled().children[0].children[0].disabled);
clock += 5400001;
for (const fn of timers.keys()) fn();
assert.equal(insert, "");
const entry = scheduled().children[0].children[0];
assert(!entry.disabled);
selected = "unexpected";
entry.action();
assert.equal(insert, "");
selected = channel.id;
entry.action();
assert.equal(insert, "Later");
assert(!scheduled());
enqueue("23:45");
assert(scheduled());
scheduled().children[0].children[1].action();
assert(!timers.size);
enqueue("30s");

server.listen(0, "127.0.0.1");
await once(server, "listening");
try {
    const client = imports["./local"].localModel("test");
    await assert.rejects(client.run("x-cloud", "", []), /local Ollama/);
    await assert.rejects(client.run("model", "", [{ content: "x".repeat(12001) }]), /Shorten/);
    await assert.rejects(client.run("missing", "", []), /unavailable/);
    const pending = client.run("model", "test", []);
    client.cancel();
    assert.equal(await pending, undefined);
    menu("TestCordAI").action();
    assert.equal(modal.children[3].value, message.content);
    await modal.children[4].children[0].onClick();
    assert.equal(requests.at(-1).messages.at(-1).content, message.content);

    for (const [name, pattern] of [["AISummarizer", /Summarize/], ["TriviaAI", /trivia/], ["AITranslate", /Translate/], ["Personify", /Rewrite/]]) {
        const input = ["AITranslate", "Personify"].includes(name);
        const item = menu(name, message, input ? "textarea-context" : "message");
        const count = requests.length;
        (name === "AISummarizer" ? item.children[1] : item).action();
        assert.equal(requests.length, count);
        await modal.children[2].onClick();
        const turns = requests.at(-1).messages;
        assert.match(turns[0].content, pattern);
        if (input) assert.equal(turns[1].content, "sample");
        if (name === "AISummarizer") assert(turns[1].content.includes("Participant 2: mine"));
    }

    const live = p.MessageTranslate;
    const count = requests.length;
    live.flux.MESSAGE_CREATE({ message });
    assert.equal(requests.length, count);
    menu("MessageTranslate").children[1].action();
    live.flux.MESSAGE_CREATE({ message: mine });
    live.flux.MESSAGE_CREATE({ message });
    for (let i = 0; i < 50 && !render("MessageTranslate", message.content); i++) await wait(10);
    assert.equal(render("MessageTranslate", message.content).children.at(-1), "sample result");
    assert.equal(requests.length, count + 1);
    assert(!render("MessageTranslate", "edited"));
    live.flux.CHANNEL_SELECT({ channelId: "456" });
    assert(!render("MessageTranslate", message.content));
} finally {
    server.close();
    server.closeAllConnections();
    for (const item of Object.values(p)) item.stop?.();
}
assert(!timers.size);
assert(!active && !observer && !Object.keys(searches).length && !handlers.keydown);
assert.equal(text.nodeValue, "Compact view");
assert.equal(attr.nodeValue, "Search plugins");
console.log("Chat 1.2 behavior and lifecycle checks passed for", Object.keys(p).length, "plugins, including loopback HTTP fixture.");
