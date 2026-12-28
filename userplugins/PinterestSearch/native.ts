/*
 * Vencord, a Discord client mod
 * Copyright (c) 2026 Vendicated and contributors
 * SPDX-License-Identifier: GPL-3.0-or-later
 */
// HexCord adaptation of TestCord src/testcordplugins/PinterestProfiles/index.tsx
import type { IpcMainInvokeEvent } from "electron";
import { RendererSettings } from "../../main/settings";

function check(event: IpcMainInvokeEvent, requireEnabled = true) {
    const { sender, senderFrame } = event;
    if (sender.isDestroyed() || !senderFrame || senderFrame !== sender.mainFrame ||
        !["https://discord.com", "https://canary.discord.com", "https://ptb.discord.com"].includes(new URL(senderFrame.url).origin))
        throw Error("Expected Discord main frame");
    if (requireEnabled && !RendererSettings.store.plugins?.PinterestSearch?.enabled) throw Error("Plugin disabled");
    return sender;
}
const jobs = new Map<number, AbortController>();
export function cancel(event: IpcMainInvokeEvent) { jobs.get(check(event, false).id)?.abort(); }
export async function search(event: IpcMainInvokeEvent, text: string, gif: boolean) {
    const sender = check(event);
    if (typeof text !== "string" || !text.trim() || text.length > 150) throw Error("Invalid search text");
    const query = text.trim() + (gif ? " gif" : "");
    const source = "/search/pins/?q=" + encodeURIComponent(query) + "&rs=typed";
    const url = new URL("https://www.pinterest.com/resource/BaseSearchResource/get/");
    url.searchParams.set("source_url", source);
    url.searchParams.set("data", JSON.stringify({ options: {
        scope: "pins", query, page_size: 30, rs: "typed", source_url: source, bookmarks: [],
        appliedProductFilters: "---", redux_normalize_feed: true
    }, context: {} }));
    cancel(event);
    const controller = new AbortController();
    jobs.set(sender.id, controller);
    const timer = setTimeout(() => controller.abort(), 12000);
    try {
        const response = await fetch(url, { signal: controller.signal, credentials: "omit", redirect: "error", headers: { Accept: "application/json" } });
        if (!response.ok) throw Error("Search unavailable");
        const data = await response.json() as any;
        const links = new Set<string>();
        for (const pin of data.resource_response.data.results.slice(0, 30)) {
            const src = pin?.images?.orig?.url ?? pin?.images?.["736x"]?.url;
            if (typeof src === "string" && /^https:\/\/i\.pinimg\.com\/[\w/.-]+\.(gif|jpe?g|png|webp)$/i.test(src) &&
                (!gif || /\.gif$/i.test(src))) links.add(src);
        }
        return [...links];
    } finally {
        clearTimeout(timer);
        if (jobs.get(sender.id) === controller) jobs.delete(sender.id);
    }
}
