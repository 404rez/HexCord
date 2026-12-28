/*
 * Vencord, a Discord client mod
 * Copyright (c) 2026 Vendicated and contributors
 * SPDX-License-Identifier: GPL-3.0-or-later
 */
// HexCord adaptation of Equicord ZipPreview by justjxke.
import { definePluginSettings } from "@api/Settings";
import definePlugin, { OptionType } from "@utils/types";

const settings = definePluginSettings({
    limit: { type: OptionType.SLIDER, default: 5, description: "Maximum download size in MB", markers: [1,2,5,10,20] },
});

let enabled = false;
const pending = new Map<HTMLElement, AbortController>();

function entries(bytes: ArrayBuffer) {
    const data = new DataView(bytes);
    const u16 = (offset: number) => data.getUint16(offset, true);
    const u32 = (offset: number) => data.getUint32(offset, true);
    let end = bytes.byteLength - 22;
    const min = Math.max(0, end - 65535);
    while (end >= min && (u32(end) !== 0x06054b50 || end + 22 + u16(end + 20) !== bytes.byteLength)) end--;
    if (end < min || u32(end + 4) || u16(end + 8) !== u16(end + 10)) throw Error("Unsupported archive");
    const count = u16(end + 10);
    let cursor = u32(end + 16);
    if (cursor + u32(end + 12) !== end || count === 65535) throw Error("Unsupported directory");
    const lines: string[] = [];
    const decoder = new TextDecoder();
    for (let i = 0; i < Math.min(count, 250); i++) {
        if (cursor + 46 > end || u32(cursor) !== 0x02014b50) throw Error("Invalid directory");
        const length = u16(cursor + 28);
        const next = cursor + 46 + length + u16(cursor + 30) + u16(cursor + 32);
        if (next > end) throw Error("Invalid record");
        const name = decoder.decode(new Uint8Array(bytes, cursor + 46, Math.min(256, length)))
            .replace(/[\u0000-\u001f\u202a-\u202e\u2066-\u2069]/g, "�");
        lines.push(name + (length > 256 ? "…" : "") + " · " + u32(cursor + 24) + " bytes");
        cursor = next;
    }
    return [count + " entries" + (count > 250 ? " (first 250 shown)" : ""), ...lines].join("\n");
}

async function preview(url: string, output: HTMLElement) {
    if (!enabled || pending.size >= 3 || !/^https:\/\/(?:cdn\.discordapp\.com|media\.discordapp\.net)\/attachments\//.test(url)) return;
    const controller = new AbortController();
    const timer = window.setTimeout(() => controller.abort(), 15000);
    pending.set(output, controller);
    output.textContent = "Reading directory…";
    try {
        const response = await fetch(url, { signal: controller.signal, credentials: "omit", redirect: "error", referrerPolicy: "no-referrer" });
        const limit = Math.min(settings.store.limit, 20) * 1000000;
        const length = Number(response.headers.get("content-length"));
        if (!response.ok || !response.body || !Number.isSafeInteger(length) || length <= 0 || length > limit) throw Error("Unsupported size");
        const bytes = new Uint8Array(length);
        const reader = response.body.getReader();
        let offset = 0;
        while (true) {
            const { done, value } = await reader.read();
            if (done) break;
            bytes.set(value, offset);
            offset += value.length;
        }
        if (offset !== length) throw Error("Incomplete archive");
        if (enabled && pending.get(output) === controller && !controller.signal.aborted) output.textContent = entries(bytes.buffer);
    } catch {
        if (enabled && pending.get(output) === controller) output.textContent = "Cannot preview this ZIP. Check its size, format or download link.";
    } finally {
        window.clearTimeout(timer);
        controller.abort();
        if (pending.get(output) === controller) pending.delete(output);
    }
}

export default definePlugin({
    name: "ZipPreview",
    description: "List filenames and sizes in small ZIP attachments on demand, without extracting files.",
    authors: [{ name: "justjxke", id: 0n }, { name: "HexCord", id: 0n }],
    tags: ["Media","Chat"],
    settings,
    dependencies: ["MessageAccessoriesAPI"],
    renderMessageAccessory({ message }) {
        const zips = message?.attachments?.filter((item: any) => /\.zip$/i.test(item.filename) && item.size <= settings.store.limit * 1000000);
        if (!zips?.length) return null;
        return zips.map((zip: any) => <div key={zip.id}>
            <button type="button" style={{ color: "var(--text-link)" }} onClick={event => {
                const output = event.currentTarget.nextElementSibling;
                if (!(output instanceof HTMLElement)) return;
                if (output.textContent) {
                    pending.get(output)?.abort();
                    pending.delete(output);
                    output.textContent = "";
                }
                else void preview(zip.url, output);
            }}>List files in {zip.filename}</button>
            <pre style={{ maxHeight: 180, overflow: "auto", whiteSpace: "pre-wrap", color: "var(--text-default)" }} />
        </div>);
    },
    start() { enabled = true; },
    stop() {
        enabled = false;
        for (const [output, request] of pending) {
            output.textContent = "";
            request.abort();
        }
        pending.clear();
    }
});
