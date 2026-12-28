// SPDX-License-Identifier: GPL-3.0-or-later
import assert from "node:assert/strict";
import { generateKeyPairSync, sign } from "node:crypto";
import { mkdtempSync, mkdirSync, readFileSync, rmSync, writeFileSync } from "node:fs";
import { createRequire } from "node:module";
import { tmpdir } from "node:os";
import { join, resolve } from "node:path";
import { gzipSync } from "node:zlib";

const require = createRequire(resolve(process.argv[2], "package.json"));
const { buildSync } = require("esbuild");
const root = mkdtempSync(join(tmpdir(), "hexcord-updates-"));
try {
    const { publicKey, privateKey } = generateKeyPairSync("ed25519");
    const config = JSON.parse(readFileSync("overlay/logic/release.json"));
    config.publicKey = publicKey.export({ format: "der", type: "spki" }).toString("base64");
    config.version = "2.2.2";
    writeFileSync(join(root, "release.json"), JSON.stringify(config));
    writeFileSync(join(root, "releaseMain.ts"), readFileSync("overlay/logic/releaseMain.ts"));
    const outfile = join(root, "main.cjs");
    buildSync({ entryPoints: [join(root, "releaseMain.ts")], bundle: true, platform: "node", outfile });
    const { applyBundle, unpack, summarize, newer, registerUpdates } = require(outfile);
    for (const tag of ["v2.2.2", "v1.99.99", "v2.3.1-dev", "v2.2.3/..", "v02.2.3"]) assert(!newer(tag));
    assert(newer("v2.2.10"));
    const asset = { name: "HexCord-2.2.3.hcu", size: 500, state: "uploaded" };
    const row = { tag_name: "v2.2.3", assets: [asset, { name: "HexCordInstaller-2.2.3.exe", download_count: 9 }] };
    assert.equal(summarize([{ ...row, prerelease: true }]).latest, "2.2.2");
    assert.equal(summarize([{ ...row, draft: true }]).latest, "2.2.2");
    assert.equal(summarize([{ ...row, assets: [] }]).latest, "2.2.2");
    assert.deepEqual(summarize([row]), { latest: "2.2.3", downloads: 9, current: "2.2.2" });

    const dist = join(root, "dist");
    mkdirSync(dist);
    const payload = Object.fromEntries(config.files.map(name => [name, "new " + name]));
    for (const name of [...config.files, "LICENSE"]) writeFileSync(join(dist, name), "old");
    writeFileSync(join(dist, "owner.txt"), "HexCord");
    writeFileSync(join(root, "settings.json"), "keep");
    function encode(payload) {
        const data = gzipSync(JSON.stringify({ payload, version: "2.2.3" }));
        return Buffer.concat([sign(null, data, privateKey), data]);
    }
    const valid = encode(payload);
    const bad = Buffer.from(valid);
    bad[65] ^= 1;
    assert.throws(() => unpack(bad, "2.2.3"));
    assert.throws(() => unpack(valid, "2.2.4"));
    assert.throws(() => unpack(encode({ ...payload, "../evil": "no" }), "2.2.3"));
    assert.throws(() => applyBundle(root, payload, Buffer.from("stale")));

    const handlers = {};
    registerUpdates({ handle: (name, fn) => handlers[name] = fn }, root, join(dist, "patcher.js"));
    const frame = { url: "https://discord.com/channels/@me" };
    const event = { senderFrame: frame, sender: { mainFrame: frame } };
    assert.throws(() => handlers["hc-check-release"]({ ...event, senderFrame: { ...frame } }));
    const original = globalThis.fetch;
    try {
        globalThis.fetch = async url => new Response(url.startsWith("https://api.github.com/") ? JSON.stringify([row]) : valid);
        await assert.rejects(handlers["hc-install-release"](event, "2.2.4"));
        await handlers["hc-install-release"](event, "2.2.3");
        await assert.rejects(handlers["hc-install-release"](event, "2.2.3"));
    } finally { globalThis.fetch = original; }
    for (const name of config.files) {
        assert.equal(readFileSync(join(dist, name), "utf8"), payload[name]);
        assert.equal(readFileSync(join(root, "before-2.2.2", name), "utf8"), "old");
    }
    assert.equal(readFileSync(join(root, "settings.json"), "utf8"), "keep");
    console.log("Release discovery, sender, signature, version, backup and installation checks passed");
} finally { rmSync(root, { recursive: true, force: true }); }
