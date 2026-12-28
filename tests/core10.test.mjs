// SPDX-License-Identifier: GPL-3.0-or-later
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { createRequire } from "node:module";
import { join, resolve } from "node:path";
import { runInNewContext } from "node:vm";

const root = resolve(process.argv[2]);
const require = createRequire(join(root, "package.json"));
const { transformSync } = require("esbuild");
const ts = require("typescript");
const read = p => readFileSync(p, "utf8").replaceAll("\r\n", "\n");
const staged = file => read(join(root,"src",file));
const families = ["core10", "chat10", "paths10", "visuals10", "core11", "chat11", "paths11", "visuals11", "core12", "chat12", "visuals12", "paths12", "chat13", "paths13", "visuals13", "core13", "chat14", "media14", "visuals14", "core14", "chat15", "media15", "profile15", "core15", "safe16", "media16", "catalog17", "backlog18", "backlog19"];
const names = new Set();
const host = JSON.parse(read(join(root,"dist/renderer.js.map")));
const dependencies = new Set(host.sourcesContent.map(s => s?.match(/definePlugin\(\{[\s\S]*?\bname:\s*"(\w+)"/)?.[1]));
for (const family of families) {
    for (const name of Object.keys(JSON.parse(read("catalog/"+family + ".json")))) {
        assert(!names.has(name), name);
        names.add(name);
        const dir = "userplugins/" + name + "/";
        const entry = host.sources.find(s => s.includes(dir + "index.ts"));
        assert(entry, name);
        const path = entry.slice(entry.indexOf(dir));
        const source = staged(path);
        assert.equal(source, read(path));
        const ast = ts.createSourceFile(path, source, ts.ScriptTarget.Latest);
        const plugin = ast.statements.find(ts.isExportAssignment).expression.arguments[0];
        const fields = Object.fromEntries(plugin.properties.map(p => [p.name?.text, p.initializer]));
        assert.equal(fields.name.text, name);
        if (name === "EnableStereo")
            for (const desktop of [true, false])
                for (const hostname of ["canary.discord.com", "discord.com", "ptb.discord.com"])
                    assert.equal(runInNewContext(fields.enabledByDefault.getText(ast), {
                        IS_DISCORD_DESKTOP: desktop, location: { hostname }
                    }), desktop && hostname === "canary.discord.com");
        for (const key of name === "EnableStereo" ? ["required", "hidden"] : ["enabledByDefault", "required", "hidden"])
            assert(!fields[key] || fields[key].kind === ts.SyntaxKind.FalseKeyword, name + " " + key);
        for (const dep of fields.dependencies?.elements ?? [])
            assert(dependencies.has(dep.text), name + " missing " + dep.text);
    }
}
assert.equal(names.size, 444);
let status = "online", account = "one";
const filters = [], feedback = [];
const common = {
    UserStore: { getCurrentUser: () => ({ id: account }) },
    ChannelStore: { getChannel: () => ({ guild_id: "g" }) },
    FluxDispatcher: { _interceptors: filters, addInterceptor: f => filters.push(f) },
    showToast: msg => feedback.push(msg.text)
};
const imports = {
    "@webpack/common": common,
    "@api/UserSettings": { getUserSetting: () => ({ getSetting: () => status, updateSetting: async v => { status = v; } }) },
    "@api/Commands": { ApplicationCommandInputType: {}, ApplicationCommandOptionType: {} },
    "@api/Settings": { definePluginSettings: defs => ({ store: Object.fromEntries(Object.entries(defs).map(([k,v])=>[k,v.default])) }) },
    "@utils/types": { __esModule: true, default: p => p, OptionType: {} },
    "@utils/discord": { getIntlMessage: k => k },
    "@components/Button": {}
};
function load(file, globals = {}) {
    const module = { exports: {} };
    const source = staged(file);
    const { code } = transformSync(source, { loader:"tsx", format:"cjs" });
    runInNewContext(code, { module, ...globals, require: id => { assert(Object.hasOwn(imports,id), id); return imports[id]; } });
    return module.exports;
}
const { presence, resetPresence } = imports["../../hexcord/presence10"] = load("hexcord/presence10.ts");
imports["../../hexcord/filter09"] = load("hexcord/filter09.ts");
const { duration } = load("userplugins/StatusCommand/index.tsx");
assert.equal(duration("1h 30m"), 5400000);
assert.equal(duration("8d"), 0);
assert.equal(duration("5m invalid"), 0);
await presence("voice","idle");
await presence("quiet","dnd");
await presence("command","invisible");
assert.equal(status,"invisible");
await presence("command");
assert.equal(status,"dnd");
await presence("quiet");
assert.equal(status,"idle");
await presence("voice");
assert.equal(status,"online");
await presence("voice","dnd");
status = "invisible";
await presence("voice");
assert.equal(status,"invisible");
await presence("quiet","dnd");
account = "two";
status = "idle";
resetPresence();
await presence("quiet");
assert.equal(status, "idle");

const smart = load("userplugins/SmartPingFilters/index.tsx").default;
smart.settings.store.blockedKeywords = "demo";
smart.settings.store.blockMode = "ghost";
smart.start();
const message = { author:{id:"other"}, content:"DEMO", mentions:["two","three"] };
const event = { type:"MESSAGE_CREATE", message };
filters[0](event);
assert.deepEqual(event.message.mentions, ["three"]);
assert.equal(message.mentions.length, 2);
smart.stop();
assert.equal(filters.length,0);
const clips = load("userplugins/ClipsEnhancements/index.tsx").default;
assert.equal(clips.patchFramerates([{value:120}]).filter(x=>x.value===120).length,1);
assert(clips.patchTimeslots([]).some(x => x.value === 30*60000));
const tidal = load("userplugins/TidalEmbeds/index.tsx").default;
assert(tidal.isTidalEmbed({url:"https://tidal.com/browse/track/123"}));
assert(!tidal.isTidalEmbed({url:"https://tidal.com.example.org/track/123"}));
assert.equal(feedback.length,0);
console.log("444 staged sources, defaults, dependencies, presence arbitration, mention filtering and media helpers passed");

const downloads = [], fetched = [];
Object.assign(imports,{
    "@components/Icons": { CloudDownloadIcon:"icon" },
    "@utils/Logger": { Logger: class { warn() {} } },
    "@utils/misc": { pluralise: n => n + " files" },
    "@utils/web": { saveFile: file => downloads.push(file.name) },
    "fflate": require("fflate"),
    "p-limit": require("p-limit")
});
const downloader = load("userplugins/DownloadAllAttachments/index.tsx",{
    AbortController, File,
    fetch: async (url, opts) => {
        assert.equal(opts.credentials, "omit");
        assert.equal(opts.redirect, "error");
        fetched.push(url);
        return new Response(new Uint8Array(5), { headers: { "content-type":"image/png" } });
    }
}).default;
const button = attachments => downloader.messagePopoverButton.render({ id:"msg", channel_id:"room", attachments });
const png = { filename:"one.png",size:5,content_type:"image/png",proxy_url:"https://media.discordapp.net/attachments/1/2/one.png" };
const text = { ...png, filename:"note.txt", content_type:"text/plain",proxy_url:"https://media.discordapp.net/attachments/1/2/note.txt" };
assert.equal(button([text, {...png,filename:"photo.exe"}, {...text,filename:"note.png"}]),null);
await button([png,text]).onClick();
assert.deepEqual(fetched,[png.proxy_url]);
assert.deepEqual(downloads,["one.png"]);
await button([{...png,size:4}]).onClick();
await button([{...png,proxy_url:"https://example.org/attachments/1/2/one.png"}]).onClick();
assert.equal(downloads.length,1);
assert.equal(fetched.length,2);
await button([png,png]).onClick();
assert.equal(downloads.at(-1),"attachments-msg.zip");
console.log("Attachment type, CDN, size and ZIP checks passed");
