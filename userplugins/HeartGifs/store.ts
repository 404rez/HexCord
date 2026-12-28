// SPDX-License-Identifier: GPL-3.0-or-later
import * as DataStore from "@api/DataStore";
import { UserStore } from "@webpack/common";

export interface Saved { url: string; folder: string; }
const key = (owner: string) => "hc-public-gifs:" + owner;

export function gifUrl(raw: string) {
    if (!raw || raw.length > 1024) return;
    try {
        const u = new URL(raw);
        if (u.protocol !== "https:" || u.username || u.password || u.port) return;
        if (!/^(?:(?:www\.)?(?:tenor\.com|giphy\.com|klipy\.com)|media\d*\.(?:giphy\.com|tenor\.com|klipy\.com))$/.test(u.hostname)) return;
        if (!/^\/(?:view|gifs|g|media)\//.test(u.pathname) && !/\.(gif|mp4|webp)$/i.test(u.pathname)) return;
        u.search = "";
        u.hash = "";
        return u.href;
    } catch { return; }
}

export function links(text: string) {
    return [...new Set((text.match(/https:\/\/[^\s<>]+/gi) ?? []).map(url => gifUrl(url.replace(/[.,!?)]+$/, "")))
        .filter((url): url is string => !!url))];
}

export async function saved(owner: string) {
    const rows = await DataStore.get<Saved[]>(key(owner)) ?? [];
    return rows.filter(row => row?.url && gifUrl(row.url) === row.url && typeof row.folder === "string");
}

export async function update(owner: string, urls: string[], folder?: string) {
    let count = 0;
    await DataStore.update<Saved[]>(key(owner), (rows = []) => {
        if (!owner || UserStore.getCurrentUser()?.id !== owner) return rows;
        const byUrl = new Map(rows.map(row => [row.url, row]));
        for (const raw of urls) {
            const url = gifUrl(raw);
            if (!url) continue;
            if (folder === undefined) { if (byUrl.delete(url)) count++; }
            else if (byUrl.has(url) || byUrl.size < 1000) {
                byUrl.set(url, { url, folder: folder.trim().slice(0, 40) || "Favorites" });
                count++;
            }
        }
        return [...byUrl.values()];
    });
    return count;
}
