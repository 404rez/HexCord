// SPDX-License-Identifier: GPL-3.0-or-later
import { readFileSync, writeFileSync } from "node:fs";
import { homedir } from "node:os";
import { join } from "node:path";
import { gzipSync } from "node:zlib";
import { createPublicKey, sign } from "node:crypto";

const { version, publicKey, files } = JSON.parse(readFileSync(new URL("../overlay/logic/release.json", import.meta.url)));
const [dist, output] = process.argv.slice(2);
if (!dist || !output) throw Error("Usage: node scripts/sign-update.mjs <desktop dist> <output directory>");
const key = readFileSync(join(homedir(), ".hexcord-release", "signing.pem"));
if (createPublicKey(key).export({ type: "spki", format: "der" }).toString("base64") !== publicKey)
    throw Error("Signing key does not match the pinned HexCord release key");
const payload = Object.fromEntries(files.map(name => [name, readFileSync(join(dist, name), "utf8")]));
if (!payload["patcher.js"].includes(publicKey) || !payload["patcher.js"].includes(version) ||
    !payload["renderer.js"].includes("HexCord") || !payload["patcher.js"].includes("Updater Disabled: true"))
    throw Error("Unexpected build");
const data = gzipSync(JSON.stringify({ version, payload }));
const path = join(output, "HexCord-" + version + ".hcu");
writeFileSync(path, Buffer.concat([sign(null, data, key), data]));
console.log(path);
