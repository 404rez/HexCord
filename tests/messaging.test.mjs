import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { createRequire } from "node:module";
import { resolve, join } from "node:path";
import { runInNewContext } from "node:vm";

const base = resolve(process.argv[2]);
const { transformSync } = createRequire(join(base, "package.json"))("esbuild");
const source = process.argv[3] === "--source";
const read = file => readFileSync(file, "utf8").replaceAll("\r\n", "\n");
let send, select, modal;
const notices = [];
const imports = {
    "@api/MessageEvents": {
        addMessagePreSendListener(fn) { assert(!send); send = fn; },
        removeMessagePreSendListener(fn) { assert.equal(send, fn); send = null; }
    },
    "@api/Settings": {
        definePluginSettings(fields) {
            const store = Object.fromEntries(Object.entries(fields).map(([k, v]) => [k, v.default]));
            return { store, use: () => store };
        }
    },
    "@utils/types": { __esModule: true, default: p => p, OptionType: { BOOLEAN: 1, STRING: 2 } },
    "@components/ConfirmModal": { ConfirmModal: "modal" },
    "@api/ChatButtons": { ChatBarButton: "button" },
    "@webpack/common": {
        FluxDispatcher: {
            subscribe(event, fn) { assert(!select); assert.equal(event, "CHANNEL_SELECT"); select = fn; },
            unsubscribe(event, fn) { assert.equal(select, fn); assert.equal(event, "CHANNEL_SELECT"); select = null; }
        },
        UserStore: { getCurrentUser: () => ({ premiumType: 0 }) },
        showToast: notice => notices.push(notice),
        openModal(render) { assert(!modal); modal = render({}); return "prompt"; },
        closeModal(id) { assert.equal(id, "prompt"); modal.onCloseCallback(); modal = null; }
    }
};
function load(path) {
    const local = read(path.replace("hexcord/", "overlay/logic/"));
    const code = source ? local : read(join(base, "src", path));
    assert.equal(code, local);
    const context = {
        module: { exports: {} },
        create: (_, props) => props,
        require(id) { assert(Object.hasOwn(imports, id), id); return imports[id]; }
    };
    runInNewContext(transformSync(code, { loader: "tsx", format: "cjs", jsxFactory: "create" }).code, context);
    return context.module.exports;
}
imports["../../hexcord/composer"] = load("hexcord/composer.tsx");
const plugins = Object.keys(JSON.parse(read("catalog/messaging.json"))).map(name => {
    const plugin = load("userplugins/" + name + "/index.ts" + (name === "Signature" ? "x" : "")).default;
    assert.equal(plugin.name, name);
    assert(!plugin.enabledByDefault && !plugin.required);
    return plugin;
});
const { Signature, FirstMessageGuard, ProfanityFilter, CustomSendWarnings, Abbreviation } =
    Object.fromEntries(plugins.map(p => [p.name, p]));
async function attempt(content, id = "a", guild = true) {
    const message = { content };
    const result = await send(id, message, {}, { channel: { id, name: "test", guild_id: guild ? "guild" : null } });
    if (result?.cancel) assert.equal(message.content, content);
    return result?.cancel ? null : message.content;
}
function accept() {
    modal.onConfirm();
    modal.onCloseCallback();
    modal = null;
}
for (const plugin of [...plugins].reverse()) plugin.start();
Signature.settings.store.text = "Regards";
ProfanityFilter.settings.store.words = "bad,тест,c++,x.y";
CustomSendWarnings.settings.store.rules = "regards=Check sign-off|be right back=Ready?";
select({ channelId: "a" });
let pending = attempt("BRB!");
assert.match(modal.subtitle, /#test.*Check sign-off.*Ready/);
assert.equal(await attempt("second send"), null);
select({ channelId: "b" });
select({ channelId: "a" });
assert.equal(await pending, null);
assert(!modal);
pending = attempt("BRB!");
modal.onCloseCallback();
modal = null;
assert.equal(await pending, null);
pending = attempt("BRB!");
accept();
assert.equal(await pending, "be right back!\n-# Regards");
Signature.chatBarButton.render({ isMainChat: true }).onClick();
assert.equal(await attempt("bad badger ТЕСТ C++ x.y xay"), "badger xay");
assert.equal(await attempt("BAD"), null);
assert.match(notices.at(-1).text, /cancelled/i);
assert.equal(notices.pop().variant, "critical");
ProfanityFilter.settings.store.duckOnEmpty = true;
assert.equal(await attempt("bad"), "🦆");
assert.equal(await attempt(""), "");
assert.equal(await attempt("https://a.org/brb `brb` <:brb:123> BTW"), "https://a.org/brb `brb` <:brb:123> by the way");
Abbreviation.settings.store.notify = true;
assert.equal(await attempt("thx"), "thanks");
assert.equal(notices.pop().text, "Shortcuts expanded: 1");
Abbreviation.settings.store.caseSensitive = true;
assert.equal(await attempt("BTW"), "BTW");
select({ channelId: "b" });
pending = attempt("hello", "b");
assert.match(modal.subtitle, /first message/);
FirstMessageGuard.stop();
assert.equal(await pending, null);
assert(!modal);
Signature.settings.store.active = true;
assert.equal(await attempt("hi", "b", false), "hi");
assert.equal(await attempt("a".repeat(2000)), "a".repeat(2000));
pending = attempt("hi");
assert.match(modal.subtitle, /Check sign-off/);
CustomSendWarnings.stop();
assert.equal(await pending, null);
assert.equal(await attempt("hi"), "hi\n-# Regards");
for (const p of plugins) p.stop();
assert(!send && !select && !modal);
for (const p of plugins) {
    p.start();
    assert(send && select);
    p.stop();
    assert(!send && !select);
}
console.log("5 composer plugins: lifecycle, channel visits, modal cancellation, ordering, transformations and length checks passed.");
