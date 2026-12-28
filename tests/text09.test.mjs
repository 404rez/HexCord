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

let listener, channelSelect, focus, modal, saved = false;
const notices = [], drawn = [];
const attrs = new Map([["autocorrect", "off"]]);
document.activeElement = Object.assign(new HTMLElement(), {
    matches: () => true,
    getAttribute: name => attrs.get(name) ?? null,
    setAttribute: (name, value) => attrs.set(name, value),
    removeAttribute: name => attrs.delete(name)
});
document.addEventListener = (name, fn) => { assert.equal(name, "focusin"); focus = fn; };
document.removeEventListener = (_, fn) => { assert.equal(fn, focus); focus = null; };
document.createElement = tag => tag === "canvas" ? {
    getContext: () => ({ fillRect() {}, measureText: text => ({ width: text.length * 22 }), fillText: text => drawn.push(text) }),
    toDataURL: type => type
} : { click() { saved = true; } };

Object.assign(common, {
    showToast: ({ text }) => notices.push(text),
    FluxDispatcher: {
        subscribe(_, fn) { assert(!channelSelect); channelSelect = fn; },
        unsubscribe(_, fn) { assert.equal(fn, channelSelect); channelSelect = null; }
    },
    Modal: "modal",
    openModal(render) { modal = render({ onClose() {} }); return "quote"; },
    closeModal(key) { assert.equal(key, "quote"); modal = null; }
});
imports["@api/Commands"] = {
    RequiredMessageOption: {}, findOption: options => options.message, sendBotMessage: (_, message) => notices.push(message.content)
};
imports["@api/MessageEvents"] = {
    addMessagePreSendListener(fn) { assert(!listener); listener = fn; },
    removeMessagePreSendListener(fn) { assert.equal(fn, listener); listener = null; }
};
imports["@components/ConfirmModal"] = { ConfirmModal: "modal" };
imports["../../hexcord/composer"] = load("hexcord/composer.tsx");
const plugins = registry("catalog/text09.json");
const { AutoCorrect, Quoter, Annoiler, Nyaaa, SecretGuard, EmbeddedURLs, GrammarFix } = plugins;
for (const plugin of Object.values(plugins)) plugin.start?.();
assert.equal(attrs.get("autocorrect"), "on");
AutoCorrect.settings.store.capitalize = false;
focus({ target: document.activeElement });
assert.equal(attrs.get("autocapitalize"), "off");
function command(plugin, message) {
    return plugin.commands[0].execute({ message }, { channel: { id: "1" } })?.content;
}
assert.equal(command(Annoiler, "A 👩‍💻"), "||A|| ||👩‍💻||");
assert(!command(Annoiler, "x".repeat(401)));
assert.match(notices.pop(), /2,000/);
Nyaaa.settings.store.faces = false;
assert.equal(command(Nyaaa, "hello cat"), "hewwo neko~");
assert.match(command(Nyaaa, "!name Luna"), /^Luna-/);
async function send(content) {
    const message = { content };
    const result = await listener("123", message, {}, { channel: {} });
    if (result?.cancel) assert.equal(message.content, content);
    return result?.cancel ? null : message.content;
}
assert.equal(await send("i dont agree. iPad works"), "I don't agree. iPad works");
GrammarFix.settings.store.punctuation = true;
assert.equal(await send("what? you cant"), "What? You can't.");
assert.equal(await send("`dont`"), "`dont`");
assert.equal(await send("https://x.com/abc/status/123?utm=abc"), "https://www.fxtwitter.com/abc/status/123");
EmbeddedURLs.settings.store.rewriteInMessages = true;
assert.equal(await send("https://x.com.invalid/abc/status/123"), "https://x.com.invalid/abc/status/123");
assert.equal(await send("see https://x.com/a/status/123."), "see https://www.fxtwitter.com/a/status/123.");
assert.equal(await send("password: only-a-fixture"), null);
assert(!notices.pop().includes("only-a-fixture"));
assert(SecretGuard.onBeforeMessageEdit("", "", { content: "password=only-a-fixture" }).cancel);
SecretGuard.settings.store.passwords = false;
assert(await send("password: only-a-fixture"));
const menu = [];
Quoter.contextMenus.message(menu, { message: { content: "Testing", author: { username: "A" } } });
menu[0].action();
assert(drawn.includes("Testing") && drawn.includes("— A"));
assert.equal(modal.children[0].src, "image/png");
assert(!saved);
modal.actions[0].onClick();
assert(saved);
for (const plugin of Object.values(plugins)) plugin.stop?.();
assert(!listener && !channelSelect && !focus && !modal);
assert.deepEqual([...attrs], [["autocorrect", "off"]]);
console.log("7 text plugins: composer, edit guard, Unicode commands, links, focus restoration and quote export passed.");
