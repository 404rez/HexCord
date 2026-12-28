/*
 * Equicord adaptation for HexCord
 * Copyright (c) 2024 Vendicated and contributors
 * SPDX-License-Identifier: GPL-3.0-or-later
 */
import { EmojiStore, Menu, showToast, StickersStore } from "@webpack/common";
import { zipSync } from "fflate";
import definePlugin from "@utils/types";

interface Asset { id: string; name: string; animated?: boolean; format_type?: number; formatType?: number; }
let job: AbortController | undefined;
export function asset(item: Asset, stickers: boolean) {
    if (!/^\d{15,20}$/.test(item.id)) return;
    const ext = stickers ? ["", "png", "png", "json", "gif"][item.format_type ?? item.formatType ?? 0] : item.animated ? "gif" : "png";
    if (!ext) return;
    const name = item.name.replace(/[^\w-]/g, "_").slice(0, 60);
    return {
        file: item.id + "_" + name + "." + ext,
        url: "https://cdn.discordapp.com/" + (stickers ? "stickers/" : "emojis/") + item.id + "." + ext
    };
}
async function download(id: string, stickers: boolean) {
    if (job) return showToast({ text: "An export is already running." });
    const items = (stickers ? StickersStore.getStickersByGuildId(id) : EmojiStore.getGuildEmoji(id)) ?? [];
    if (!items.length) return showToast({ text: "No assets in the local server cache." });
    const controller = job = new AbortController();
    const files: Record<string, Uint8Array> = {};
    let size = 0;
    try {
        for (const item of items) {
            const info = asset(item, stickers);
            if (!info) continue;
            const res = await fetch(info.url, { credentials: "omit", redirect: "error", signal: controller.signal });
            if (res.status === 429) break;
            if (!res.ok) continue;
            const bytes = new Uint8Array(await res.arrayBuffer());
            if (controller.signal.aborted) return;
            size += bytes.length;
            if (size > 32 * 1024 * 1024) break;
            files[info.file] = bytes;
        }
        const count = Object.keys(files).length;
        if (!count) throw Error();
        const url = URL.createObjectURL(new Blob([new Uint8Array(zipSync(files, { level: 0 }))], { type: "application/zip" }));
        try {
            const link = document.createElement("a");
            link.href = url;
            link.download = id + (stickers ? "-stickers.zip" : "-emoji.zip");
            link.click();
            showToast({ text: "Exported " + count + " of " + items.length + " assets." });
        } finally { setTimeout(() => URL.revokeObjectURL(url), 1000); }
    } catch {
        if (!controller.signal.aborted) showToast({ text: "Could not export server assets.", variant: "critical" });
    } finally { if (job === controller) job = undefined; }
}
function menu(children: any[], { guild }: any) {
    if (!guild?.id) return;
    children.push(<Menu.MenuItem id="hc-assets" label="Export server assets">
        <Menu.MenuItem id="hc-emoji" label="Download emoji ZIP" action={() => download(guild.id, false)} />
        <Menu.MenuItem id="hc-stickers" label="Download sticker ZIP" action={() => download(guild.id, true)} />
        {job && <Menu.MenuItem id="hc-cancel-export" label="Cancel export" action={() => job?.abort()} />}
    </Menu.MenuItem>);
}

export default definePlugin({
    name: "GuildPickerDumper",
    description: "Export server emoji or sticker images to a ZIP from the server menu.",
    authors: [{ name: "Cortex", id: 0n }, { name: "Samwich", id: 0n }, { name: "Synth", id: 0n }, { name: "thororen", id: 0n }],
    tags: ["Utility", "Servers"],
    contextMenus: { "guild-context": menu, "guild-header-popout": menu },
    stop() { job?.abort(); job = undefined; }
});
