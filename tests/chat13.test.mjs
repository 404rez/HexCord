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

function load(path) {
    const local = read(path.replace("hexcord/", "overlay/logic/"));
    const code = source ? local : read(join(base, "src", path));
    assert.equal(code, local);
    const context = {
        module: { exports: {} }, document, File, URL, Date, AudioContext, TextDecoder, Image, setTimeout: schedule, clearTimeout: cancel,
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

let active, dialog, sent, closedAudio, tone, file, prompt, timer, toast, view, gifRequest;
const tasks = new Set(), listeners = new Map(), storage = new Map();
const schedule = (fn, delay) => { timer = { fn, delay }; tasks.add(fn); return fn; };
const cancel = fn => tasks.delete(fn);
const channel = { id: "987", guild_id: "876", isDM: () => true };
let current = channel.id;
const author = { id: "12", username: "A", getAvatarURL: () => "https://cdn.discordapp.com/avatars/12/avatar.png" };
const gif = "https://media.tenor.com/abc/kitten.gif";
const message = { id: "234", channel_id: channel.id, author, content: "sample " + gif, state: "SENT", timestamp: new Date() };
const mine = { ...message, id: "235", content: "my message", author: { id: "me", username: "Me" } };
const history = [message, { ...message, id: "233", blocked: true, content: "https://media.tenor.com/other/cat.gif" }, mine];
const removed = [];
function element(type, props, ...children) { return { type, ...props, children: children.flat() }; }
function render(el) { return typeof el.type === "function" ? el.type(el) : el; }
const drawing = [];
const ctx = new Proxy({ measureText: text => ({ width: text.length * 22 }) }, {
    get: (obj, key) => key in obj ? obj[key] : (...args) => drawing.push([key, ...args])
});
const canvas = { getContext: () => ctx, toDataURL: () => "data:image/png;base64,abc", toBlob: fn => fn(new Blob(["fixture"])) };
const attrChanges = [];
const tags = ["script", "iframe", "a", "style", "input"].map(localName => ({
    namespaceURI: "http://www.w3.org/1999/xhtml", localName,
    attributes: ["style", "onload", "href", "src"].map(name => ({ name })),
    remove() { attrChanges.push(localName); }, removeAttribute(attr) { attrChanges.push(localName + "." + attr); }
}));
const document = {
    addEventListener(key, fn) { listeners.set(key, fn); },
    removeEventListener(key, fn) { assert.equal(listeners.get(key), fn); listeners.delete(key); },
    createElement: tag => tag === "canvas" ? canvas : { content: { querySelectorAll: () => tags } }
};
class Image {
    set src(url) { assert(url.startsWith("https://cdn.discordapp.com/")); this.onload(); }
}
class AudioContext {
    currentTime = 0;
    createOscillator() {
        return { frequency: { setValueAtTime(n) { tone = n; }, exponentialRampToValueAtTime() {} }, connect() {}, start() {}, stop() {} };
    }
    createGain() { return { gain: { setValueAtTime() {}, exponentialRampToValueAtTime() {} }, connect() {} }; }
    async close() { closedAudio = true; }
}
Object.assign(common, {
    ChannelStore: { getChannel: () => channel }, SelectedChannelStore: { getChannelId: () => current },
    MessageStore: { getMessages: () => ({ _array: history }), getMessage: (_, id) => history.find(m => m.id === id) },
    Modal: "modal", TextInput: "input",
    openModal(fn, opts) { active = opts.modalKey; dialog = render(fn({ onClose() { active = undefined; } })); return active; },
    closeModal(key) { if (key === active) active = undefined; },
    showToast: data => { toast = data.text; },
    useState: initial => [initial, () => {}], useStateFromStores: (_, fn) => fn(),
    useMemo: fn => fn(), useEffect: fn => fn(), useRef: v => ({ current: v === null ? canvas : v }),
    RestAPI: {
        async get(opts) {
            gifRequest = opts;
            return { body: [{ src: "https://not.tenor.com/test" }, { src: gif, title: "cat" }] };
        },
        async del(opts) { removed.push(opts.url); }
    }
});
Object.assign(imports, {
    "@api/DataStore": {
        async get(key) { return storage.get(key); },
        async update(key, fn) { storage.set(key, fn(storage.get(key))); }
    },
    "@api/Commands": {
        ApplicationCommandInputType: { BUILT_IN: 1 }, ApplicationCommandOptionType: { STRING: 3 },
        findOption: (args, name, fallback) => args[name] ?? fallback
    },
    "@api/ChatButtons": { ChatBarButton: "chatbutton" },
    "@components/Button": { Button: "button" },
    "@components/ConfirmModal": { ConfirmModal: "confirm" },
    "@utils/web": { saveFile: value => file = value },
    "@utils/discord": { insertTextIntoChatInputBox: value => sent = value },
    "../../hexcord/files11": { preview: (_, pattern, limit, View) => {
        assert(pattern.test("page.html") && !pattern.test("page.exe") && limit <= 262144);
        view = View;
        return { renderMessageAccessory: () => null };
    } },
    "../TestCordAI/local": { modelOption: { default: "local" }, localModel: () => ({
        stop() {}, preview(...args) { prompt = args; }
    }) }
});
const library = imports["./store"] = imports["../HeartGifs/store"] = load("userplugins/HeartGifs/store.ts");
const p = registry("catalog/chat13.json");
const menu = (name, m = message, key = "message") => {
    const children = [];
    p[name].contextMenus[key](children, { user: author, message: m, channel });
    return children[0];
};
for (const plugin of Object.values(p)) plugin.start?.();
assert(!library.gifUrl("https://media.tenor.com.evil.example/a.gif"));
assert(!library.gifUrl("https://cdn.discordapp.com/attachments/1/2/file.gif"));
assert.equal(library.gifUrl(gif + "?signed=abc"), gif);
await menu("HeartGifs").action();
await dialog.children[1].onClick();
assert.equal((await library.saved("me")).length, 1);
await p.HeartGifs.toolboxActions["Heart GIFs"]();
dialog.children[4].children[1].children[0].onClick();
assert.equal(sent, gif + " ");
menu("SaveUserGifs", message, "user-context").action();
assert(dialog.title.includes("1 links"));
await dialog.onConfirm();
assert.equal((await library.saved("me"))[0].folder, "Collected");
await library.update("me", [gif]);
assert.equal((await library.saved("me")).length, 0);
const command = p.GifSources.commands[0];
assert.equal(command.name, "gifsearch");
await command.execute({ query: "cat" }, { channel });
assert.equal(gifRequest.query.q, "cat");
assert.equal(dialog.children[0].children.length, 1);
sent = "";
current = "other";
dialog.children[0].children[0].onClick();
assert(!sent);
current = channel.id;
dialog.children[0].children[0].onClick();
assert.equal(sent, gif + " ");

p.EvenClean.toolboxActions["Review my messages"]();
assert.equal(dialog.children.length, 4);
dialog.children.at(-1).children.at(-1).onClick();
assert.equal(dialog.type, "confirm");
assert.equal(removed.length, 0);
current = "other";
await dialog.onConfirm();
assert.equal(removed.length, 0);
current = channel.id;
await dialog.onConfirm();
assert.deepEqual(removed, ["/channels/987/messages/235"]);
assert(!menu("SelfDestruct"));
menu("SelfDestruct", mine).action();
assert.equal(timer.delay, 60000);
menu("SelfDestruct", mine).action();
assert(!tasks.size);
menu("SelfDestruct", mine).action();
timer.fn();
assert.equal(removed.length, 1);
await dialog.onConfirm();
assert.equal(removed.length, 2);
assert.equal(removed[1], removed[0]);
p.SelfDestruct.flux.CHANNEL_SELECT({});
assert(!tasks.size);
menu("SelfDestruct", mine).action();

assert(!menu("AutoResponder", mine));
menu("AutoResponder").action();
assert.equal(prompt.at(-1), message.content);
p.AutoResponder.settings.store.avoid = "sample";
assert(!menu("AutoResponder"));
const away = p.DMAway;
const awayPanel = () => render(away.chatBarButton.render({ channel, isMainChat: true }));
sent = "";
awayPanel().children[0].onClick();
away.flux.MESSAGE_CREATE({ message });
assert(!sent);
awayPanel().children[1].onClick();
assert.equal(sent, away.settings.store.message);
away.flux.MESSAGE_CREATE({ message });
assert(!awayPanel().children[1]);

p.Soggy.toolboxActions["Soggy cat"]();
dialog.children[0].children[1].onClick();
assert.equal(tone, 340);
p.SekaiStickers.toolboxActions["Create sticker"]();
assert(drawing.some(call => call[0] === "strokeText" && call[1] === "Hello!"));
dialog.children.at(-1).onClick();
assert.equal(file.name, "sticker.png");
menu("QuoterEnhanced", { ...message, content: "مرحبا" }).action();
assert.equal(ctx.direction, "rtl");
assert(drawing.some(call => call[0] === "drawImage"));
dialog.children[1].onClick();
assert.equal(file.name, "portrait.png");
assert(!menu("QuoterEnhanced", { ...message, content: "||spoiler||" }));

assert(!menu("MessageLoggerEnhanced"));
menu("MessageLoggerEnhanced", { ...message, content: "red apple", editHistory: [{ content: "red pear" }] }).action();
assert.equal(dialog.children[0].children[1].children[0], "pear");
assert.equal(dialog.children[0].children[2].children[0], "apple");
const preview = view({ data: new TextEncoder().encode("<p>fixture</p>") });
const frame = preview.children[1].children[0];
assert.equal(frame.sandbox, "");
assert.match(frame.srcDoc, /default-src 'none'/);
for (const action of ["script", "input", "iframe", "a.href", "a.onload", "a.src"]) assert(attrChanges.includes(action));
assert(!attrChanges.includes("a.style"));
for (const plugin of Object.values(p)) plugin.stop?.();
assert(!active && !listeners.size && !tasks.size && closedAudio);
console.log("Chat 1.3 checked", Object.keys(p).length, "plugins with host fixtures.");
