// SPDX-License-Identifier: GPL-3.0-or-later
import { createPublicKey, randomBytes, verify } from "node:crypto";
import { existsSync, lstatSync, mkdtempSync, readFileSync, readdirSync, renameSync, rmSync, writeFileSync } from "node:fs";
import { join } from "node:path";
import { gunzipSync } from "node:zlib";
import type { IpcMainInvokeEvent } from "electron";
import release from "./release.json";

const repo = "404rez/HexCord";
const limit = 16 * 1024 * 1024;
const owned = [...release.files, "owner.txt", "LICENSE"];
const key = createPublicKey({ key: Buffer.from(release.publicKey, "base64"), type: "spki", format: "der" });

export function newer(tag: string, current = release.version) {
    if (!/^v(0|[1-9]\d{0,5})\.(0|[1-9]\d{0,5})\.(0|[1-9]\d{0,5})$/.test(tag)) return false;
    const parts = current.split(".").map(Number);
    for (const [i, n] of tag.slice(1).split(".").map(Number).entries())
        if (n !== parts[i]) return n > parts[i];
    return false;
}

type Release = { tag_name: string; draft: boolean; prerelease: boolean; assets: { name: string; download_count: number; size: number; state: string; }[]; };
export function summarize(rows: Release[]) {
    let downloads = 0;
    let latest = release.version;
    for (const row of rows) {
        if (row.draft || row.prerelease || !Array.isArray(row.assets)) continue;
        const version = row.tag_name.slice(1);
        for (const asset of row.assets) {
            if (asset.name === "HexCordInstaller-" + version + ".exe" && Number.isSafeInteger(asset.download_count))
                downloads += asset.download_count;
            if (newer(row.tag_name, latest) && asset.name === "HexCord-" + version + ".hcu"
                && asset.size > 64 && asset.size <= limit && asset.state === "uploaded") latest = version;
        }
    }
    return { downloads, latest, current: release.version };
}

export function unpack(bytes: Buffer, version: string) {
    const compressed = bytes.subarray(64);
    if (!newer("v" + version) || bytes.length > limit || !verify(null, compressed, key, bytes.subarray(0, 64)))
        throw Error("Invalid update signature or version");
    const data = JSON.parse(gunzipSync(compressed, { maxOutputLength: 48 * 1024 * 1024 }).toString("utf8"));
    if (data.version !== version || Object.keys(data.payload).length !== release.files.length ||
        !release.files.every(f => typeof data.payload[f] === "string" && data.payload[f].length))
        throw Error("Invalid update contents");
    return data.payload as Record<string, string>;
}

// The backup and staging directories share a volume with dist. Never touch user settings.
export function applyBundle(root: string, payload: Record<string, string>, running: Buffer) {
    const dist = join(root, "dist");
    const backup = join(root, "before-" + release.version);
    if (lstatSync(dist).isSymbolicLink() || existsSync(backup) ||
        readdirSync(dist).some(name => !owned.includes(name)) ||
        owned.some(name => !lstatSync(join(dist, name)).isFile()) ||
        readFileSync(join(dist, "owner.txt"), "utf8") !== "HexCord" ||
        !readFileSync(join(dist, "patcher.js")).equals(running))
        throw Error("Installation changed. Restart Discord or repair HexCord.");
    const temp = mkdtempSync(join(root, "update-"));
    try {
        for (const file of owned)
            writeFileSync(join(temp, file), release.files.includes(file) ? payload[file] : readFileSync(join(dist, file)), { flag: "wx" });
        renameSync(dist, backup);
        try { renameSync(temp, dist); }
        catch (error) { renameSync(backup, dist); throw error; }
    } finally {
        if (existsSync(temp)) rmSync(temp, { recursive: true });
    }
}

async function request(url: string, max: number) {
    const res = await fetch(url, { signal: AbortSignal.timeout(60000), headers: { "User-Agent": "HexCord-Updates" } });
    if (!res.ok || !res.body || Number(res.headers.get("content-length")) > max) throw Error("Release unavailable");
    const reader = res.body.getReader();
    const chunks: Uint8Array[] = [];
    let total = 0;
    for (;;) {
        const { value, done } = await reader.read();
        if (done) break;
        if ((total += value.length) > max) { await reader.cancel(); throw Error("Unexpected release size"); }
        chunks.push(value);
    }
    return Buffer.concat(chunks);
}

export function registerUpdates(ipc: Electron.IpcMain, root: string, file: string) {
    const dist = join(root, "dist");
    if (file !== join(dist, "patcher.js") || !existsSync(join(dist, "owner.txt"))) return;
    const running = readFileSync(file);
    let cached: Promise<ReturnType<typeof summarize>> | undefined;
    let expires = 0;
    let busy = false;
    function authorize(e: IpcMainInvokeEvent) {
        if (!e.senderFrame || e.senderFrame !== e.sender.mainFrame ||
            !["https://discord.com", "https://canary.discord.com", "https://ptb.discord.com"].includes(new URL(e.senderFrame.url).origin))
            throw Error("Unexpected update request");
    }
    function check() {
        if (!cached || Date.now() > expires) {
            expires = Date.now() + 15 * 60_000;
            cached = request("https://api.github.com/repos/" + repo + "/releases?per_page=100", 4 * 1024 * 1024)
                .then(bytes => summarize(JSON.parse(bytes.toString("utf8"))))
                .catch(error => { expires = Date.now() + 60000; throw error; });
        }
        return cached;
    }
    // One random installation key across Stable, PTB, Canary and Development.
    // Opt-out stops other open clients on their next tick.
    const consent = join(root, "activity-opt-in");
    function identity() {
        if (!existsSync(consent)) return "";
        const value = readFileSync(consent, "utf8");
        return /^[0-9a-f]{64}$/.test(value) ? value : "";
    }
    let pulsePending = false;
    async function pulse() {
        if (pulsePending) return;
        pulsePending = true;
        try {
            const id = identity();
            if (!id) return;
            const res = await fetch("https://hexcord.tincord.lol/v1/pulse", {
                method: "POST", redirect: "error", headers: { "Content-Type": "text/plain" },
                body: id, signal: AbortSignal.timeout(10000)
            });
            if (res.status !== 204) throw Error("HTTP " + res.status);
        } catch (error) {
            console.warn("HexCord activity relay unavailable", error);
        } finally { pulsePending = false; }
    }
    const interval = setInterval(pulse, 60000);
    interval.unref();
    void pulse();
    ipc.handle("hc-activity", (e, enabled?: boolean) => {
        authorize(e);
        if (enabled === true && !identity()) {
            writeFileSync(consent, randomBytes(32).toString("hex"), { flag: "wx", mode: 0o600 });
            void pulse();
        } else if (enabled === false) {
            rmSync(consent, { force: true });
        }
        return !!identity();
    });
    ipc.handle("hc-check-release", e => { authorize(e); return check(); });
    ipc.handle("hc-install-release", async (e, target: string) => {
        authorize(e);
        if (busy) throw Error("Update in progress");
        busy = true;
        try {
            if (!newer("v" + target) || target !== (await check()).latest) throw Error("Release changed");
            const url = "https://github.com/" + repo + "/releases/download/v" + target + "/HexCord-" + target + ".hcu";
            const payload = unpack(await request(url, limit), target);
            applyBundle(root, payload, running);
        } finally { busy = false; }
    });
}
