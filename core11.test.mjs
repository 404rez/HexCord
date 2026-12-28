// SPDX-License-Identifier: GPL-3.0-or-later
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { createRequire } from "node:module";
import { join, resolve } from "node:path";
import { runInNewContext } from "node:vm";

const root = resolve(process.argv[2]);
const require = createRequire(join(root, "package.json"));
const { transformSync } = require("esbuild");
let status = "online", owner = "one", listener;
const uploads = [];
const common = {
    UserStore: { getCurrentUser: () => ({ id: owner }) },
    SelectedChannelStore: { getChannelId: () => "1" },
    ChannelStore: { getChannel: id => ({ id }) },
    DraftType: {}, UploadHandler: { promptToUpload: files => uploads.push(files) }
};
const imports = {
    "@webpack/common": common,
    "@components/Button": {},
    "@api/UserSettings": { getUserSetting: () => ({ getSetting: () => status, updateSetting: async v => { status = v; } }) },
    "@api/Settings": { definePluginSettings: defs => ({ store: { extensions: defs.extensions.default } }) },
    "@utils/types": { __esModule: true, default: p => p, OptionType: {} },
    fflate: require("fflate")
};
function load(path, globals = {}) {
    const module = { exports: {} };
    const source = readFileSync(join(root, "src", path), "utf8");
    const { code } = transformSync(source, { loader:"tsx", format:"cjs" });
    runInNewContext(code, { module, URL, TextDecoder, File, ...globals,
        require: id => { assert(Object.hasOwn(imports,id), id); return imports[id]; } });
    return module.exports;
}
const { presence } = load("prismdock/presence10.ts");
for (const [key, value, expected] of [
    ["voice","idle"], ["away","invisible"], ["command","dnd"],
    ["command",undefined,"invisible"], ["away",undefined,"idle"], ["voice",undefined,"online"]
]) {
    await presence(key,value);
    assert.equal(status,expected ?? value);
}
let requests = 0;
const files = imports["../../prismdock/files11"] = load("prismdock/files11.tsx", {
    fetch: async (url, opts) => {
        requests++;
        assert.equal(opts.credentials,"omit");
        assert.equal(opts.redirect,"error");
        return new Response("abc");
    }
});
const file = { filename:"file.zip", url:"https://cdn.discordapp.com/attachments/1/2/file.zip", size:3 };
assert(!files.attachmentUrl(file.url.replace(".com",".com.example.org")));
await assert.rejects(files.readAttachment(file,2),/Unsupported/);
const hooks = files.preview("Open",/zip$/,4,()=>null);
const render = f => hooks.renderMessageAccessory({ message:{ attachments:[f] } });
hooks.start();
assert.equal(render({...file,spoiler:true}),null);
hooks.stop();
assert.equal(render(file),null);
assert.equal(requests,0);
assert.equal(new TextDecoder().decode(await files.readAttachment(file,4)),"abc");
await assert.rejects(files.readAttachment({...file,size:2},4),/Unexpected/);
await assert.rejects(files.readAttachment({...file,size:4},4),/Incomplete/);
const { directory } = load("userplugins/Zip/index.tsx");
assert.throws(()=>directory(new Uint8Array(5)),/Unsupported/);
class Element {
    closest(selector) { return selector.startsWith("main form") ? this : null; }
    querySelector() { return true; }
    isConnected = true;
}
const zipper = load("userplugins/AutoZipper/index.tsx", {
    Element, document: {
        addEventListener: (_,fn) => { listener = fn; },
        removeEventListener: (_,fn) => { assert.equal(listener,fn); listener = undefined; },
        querySelectorAll: () => [{}]
    }
}).default;
zipper.start();
const drop = () => listener({ target:new Element(), preventDefault(){}, stopImmediatePropagation(){},
    dataTransfer:{files:[new File(["abc"],"sample.csv")]} });
await drop();
const archive = uploads[0][0];
assert.equal(archive.name,"sample.csv.zip");
const [row] = directory(new Uint8Array(await archive.arrayBuffer()));
assert.equal(row.name,"sample.csv");
assert.equal(row.bytes,3);
const switching = drop();
owner = "two";
await switching;
const stopping = drop();
zipper.stop();
await stopping;
assert.equal(listener,undefined);
assert.equal(uploads.length,1);
console.log("Away restoration, preview limits, ZIP directory and drop cancellation passed");
