// SPDX-License-Identifier: GPL-3.0-or-later
import assert from "node:assert/strict";
import { createRequire } from "node:module";
import { readFileSync } from "node:fs";
import { join, resolve } from "node:path";
import { runInNewContext } from "node:vm";

const root = resolve(process.argv[2]);
const { transformSync } = createRequire(join(root, "package.json"))("esbuild");
let copied, modal, saved;
const frames = [];
const imports = {
    "@api/ChatButtons": {},
    "@utils/types": { __esModule: true, default: p => p },
    "@utils/web": { saveFile: file => saved = file },
    "@utils/discord": { copyWithToast: async value => copied = value },
    "@components/Button": {},
    "@webpack/common": {
        React: { useSyncExternalStore: (_, read) => read() },
        openModal: render => modal = render({}),
        closeModal: () => modal = undefined
    },
    "../../prismdock/gif12": { encoder: (w, h, title) => ({
        frame: (_, delay) => frames.push(delay), finish: () => [w, h, title]
    }) }
};
function load(name) {
    const module = { exports: {} };
    const src = readFileSync(join(root, "src/userplugins", name, "index.tsx"), "utf8");
    runInNewContext(transformSync(src, { format: "cjs", loader: "tsx", jsxFactory: "ui" }).code, {
        module, URL, performance, setTimeout,
        ui: (tag, props) => ({ tag, props }),
        require: key => { assert(Object.hasOwn(imports, key), key); return imports[key]; }
    });
    const plugin = module.exports.default;
    assert.equal(plugin.name, name);
    assert(!plugin.enabledByDefault && !plugin.required);
    return module.exports;
}

const badge = load("CopyProfileId").default.userProfileBadge;
const user = { userId: "123456789012345678" };
assert(!badge.shouldShow({ userId: "invalid" }));
assert(badge.shouldShow(user));
badge.component(user).props.onClick({ stopPropagation() {} });
assert.equal(copied, user.userId);

const talk = load("TalkInReverse").default;
const toggle = () => talk.chatBarButton.render({ isMainChat: true, channel: { id: "1" } }).props.onClick();
function send(content, id = "1", props = {}) {
    const msg = { content };
    talk.onBeforeMessageSend(id, msg, {}, { content, ...props });
    return msg.content;
}
assert.equal(send("abc"), "abc");
toggle();
assert.equal(send("a👍🏽b"), "b👍🏽a");
assert.equal(send("hello"), "olleh");
assert.equal(send("hello","2"), "hello");
assert.equal(send("hello","1",{content:"original"}), "hello");
assert.equal(send("hello","1",{hasAttachments:true}), "hello");
for (const text of ["/reverse abc", "see https://site", "code @a", "||spoiler||", "hi!"]) assert.equal(send(text), text);
for (const reset of [talk.flux.CHANNEL_SELECT, talk.flux.LOGOUT, talk.stop]) {
    reset();
    assert.equal(send("hello"), "hello");
    toggle();
}
toggle();
assert.equal(send("hello"), "hello");

const { default: caption, mediaURL, capture } = load("GifCaptioner");
const url = "https://media.tenor.com/example/demo.mp4";
for (const src of ["javascript:noop", "http://media.tenor.com/x", "https://cdn.discordapp.com.bad.example", "https://user@media.tenor.com/x"]) assert(!mediaURL(src));
assert.equal(mediaURL(url), url);
const patch = caption.patches[0].replacement;
assert(patch.match.test("children:[this.renderGIF()]"));
assert(patch.match.test("children:[$self.improve(this.renderGIF())]"));
assert.equal(caption.caption(url), null);
caption.start();
caption.caption(url).props.onClick({ stopPropagation() {} });
assert.equal(modal.props.src, url);
const video = { videoWidth: 80, videoHeight: 90, ended: true };
await capture(video, "Test", { aborted: true });
assert.equal(saved, undefined);
await capture(video, "Test", { aborted: false });
assert.deepEqual(saved, [80,90,"Test"]);
assert.deepEqual(frames, [80]);
await assert.rejects(capture({ ...video, videoWidth: 100000 }, "Test", {}));
caption.stop();
assert.equal(modal, undefined);
assert.equal(caption.caption(url), null);
console.log("Profile ID, channel-specific composer and GIF picker behavior passed in host fixtures.");
