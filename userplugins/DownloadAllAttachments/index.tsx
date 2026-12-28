// HexCord adaptation of Equicord · src/equicordplugins/downloadAllAttachments/index.tsx
/*
 * Vencord, a Discord client mod
 * Copyright (c) 2026 Vendicated and contributors
 * SPDX-License-Identifier: GPL-3.0-or-later
 */

import { definePluginSettings } from "@api/Settings";
import { CloudDownloadIcon } from "@components/Icons";
import { Logger } from "@utils/Logger";
import { pluralise } from "@utils/misc";
import definePlugin, { OptionType } from "@utils/types";
import { saveFile } from "@utils/web";
import type { Message, MessageAttachment } from "@vencord/discord-types";
import { ChannelStore, Menu, showToast } from "@webpack/common";
import { zipSync } from "fflate";
import pLimit from "p-limit";

const logger = new Logger("DownloadAllAttachments");

const settings = definePluginSettings({
    popover: { type: OptionType.BOOLEAN, default: true, description: "Show download button when hovering messages" },
    downloadAllFileTypes: {
        type: OptionType.BOOLEAN,
        description: "Also download non-media attachments. Only enable this if you trust what people send you.",
        default: false
    }
});

const MAX_ZIP_BYTES = 64 * 1024 ** 2;

function uniqueFilenames(originals: string[]) {
    const used = new Set<string>();

    return originals.map((filename, index) => {
        let original = filename.replace(/[\x00-\x1f\\/:*?"<>|\u202a-\u202e\u2066-\u2069]/g, "_").replace(/^[. ]+|[. ]+$/g, "");
        if (!original || /^(?:con|prn|aux|nul|com\d|lpt\d)(?:\.|$)|^__proto__$/i.test(original))
            original = "file-" + index + "-" + original;
        const dot = original.lastIndexOf(".");
        const base = dot > 0 ? original.slice(0, dot) : original;
        const ext = dot > 0 ? original.slice(dot) : "";

        let name = original;
        for (let i = 1; used.has(name.toLowerCase()); i++) name = `${base}_${i}${ext}`;
        used.add(name.toLowerCase());
        return name;
    });
}

function media(file: MessageAttachment) {
    return /^(image|audio|video)\//i.test(file.content_type ?? "") &&
        /\.(?:png|jpe?g|gif|webp|avif|bmp|mp4|mov|webm|m4v|mp3|wav|flac|ogg|opus|m4a)$/i.test(file.filename);
}

async function fetchAttachment(attachment: MessageAttachment, signal: AbortSignal, all: boolean) {
    const sources = [attachment.proxy_url];
    if (all || media(attachment)) sources.push(attachment.url);
    if (!sources.some(Boolean)) throw new Error("Missing attachment URL");

    let res: Response | undefined;
    for (const source of sources) {
        if (signal.aborted) throw Error("Cancelled");
        if (!source || !/^https:\/\/(?:cdn\.discordapp\.com|media\.discordapp\.net)\/(?:ephemeral-)?attachments\//i.test(source)) continue;
        res = await fetch(source, { credentials: "omit", redirect: "error", signal }).catch(() => undefined);
        if (res?.ok) break;
    }
    if (!res?.ok) throw new Error(res ? `HTTP ${res.status}` : "Network error");

    if (!res.body) throw Error("Empty response");
    if (!all && !/^(image|audio|video)\//i.test(res.headers.get("content-type") ?? "")) {
        await res.body.cancel();
        throw Error("Unexpected content type");
    }
    const reader = res.body.getReader();
    const data = new Uint8Array(attachment.size);
    let offset = 0;
    for (;;) {
        const { done, value } = await reader.read();
        if (done) return data.subarray(0, offset);
        if (offset + value.length > data.length) {
            await reader.cancel();
            throw Error("Attachment exceeds its declared size");
        }
        data.set(value, offset);
        offset += value.length;
    }
}

const jobs = new Map<string, AbortController>();

async function downloadAll(message: Message, signal: AbortSignal) {
    const { id } = message;
    const all = settings.store.downloadAllFileTypes;
    const attachments = message.attachments.filter(a => all || media(a));
    if (!attachments.length) return showToast({ text: "No supported media attachments." });
    if (attachments.some(a => !Number.isSafeInteger(a.size) || a.size < 0) || attachments.reduce((sum, a) => sum + a.size, 0) > MAX_ZIP_BYTES)
        return showToast({ text: "These attachments are too large to zip. Save them one by one instead.", variant: "critical" });

    const names = uniqueFilenames(attachments.map(a => a.filename));
    const limit = pLimit(4);
    const results = await Promise.allSettled(attachments.map(a => limit(() => fetchAttachment(a, signal, all))));

    if (signal.aborted) return;
    const files: Record<string, Uint8Array> = Object.create(null);
    results.forEach((result, i) => {
        if (result.status === "fulfilled") files[names[i]] = result.value;
        else logger.warn("Failed to download attachment");
    });

    const saved = Object.keys(files);
    const failed = attachments.length - saved.length;
    if (!saved.length)
        return showToast({ text: "Could not download any attachments.", variant: "critical" });

    saveFile(saved.length === 1
        ? new File([files[saved[0]] as BlobPart], saved[0])
        : new File([zipSync(files, { level: 0 }) as BlobPart], `attachments-${id}.zip`, { type: "application/zip" }));

    if (failed === 0)
        showToast({ text: `Saved ${pluralise(saved.length, "attachment")}.`, variant: "success" });
    else
        showToast({ text: `Saved ${saved.length} of ${attachments.length} attachments. ${failed} failed.`, variant: "critical" });
}

async function queueDownload(message: Message) {
    if (jobs.size) return showToast({ text: "Another attachment download is in progress." });
    const job = new AbortController();
    jobs.set(message.id, job);
    try {
        await downloadAll(message, job.signal);
    } catch {
        if (!job.signal.aborted) showToast({ text: "Could not save attachments.", variant: "critical" });
    } finally {
        if (jobs.get(message.id) === job) jobs.delete(message.id);
    }
}

export default definePlugin({
    name: "DownloadAllAttachments",
    description: "Adds a popover button to download all attachments in a message at once.",
    tags: ["Utility", "Chat"],
    authors: [{ name: "dhopcs", id: 0n }, { name: "ShaunLWM", id: 0n }],
    dependencies: ["MessagePopoverAPI"],
    settings,
    stop() {
        jobs.forEach(job => job.abort());
        jobs.clear();
    },
    contextMenus: { "message"(children, {message}) {
        if (!message?.attachments?.some((a: MessageAttachment) => settings.store.downloadAllFileTypes || media(a))) return;
        children.push(<Menu.MenuItem id="hc-download-attachments" label={settings.store.downloadAllFileTypes ? "Download all attachments" : "Download media attachments"} action={() => queueDownload(message)}/>);
    } },
    messagePopoverButton: {
        icon: CloudDownloadIcon,
        render(message: Message) {
            if (settings.store.popover === false || !message.attachments.some(a => settings.store.downloadAllFileTypes || media(a))) return null;
            return {
                label: settings.store.downloadAllFileTypes ? "Download All Attachments" : "Download Media Attachments",
                icon: CloudDownloadIcon,
                message,
                channel: ChannelStore.getChannel(message.channel_id),
                onClick: () => queueDownload(message)
            };
        }
    }
});
