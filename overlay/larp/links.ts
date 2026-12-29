/*
 * Bytecord, an unofficial build of Vencord
 * Copyright (c) 2026 Bytecord contributors
 * SPDX-License-Identifier: GPL-3.0-or-later
 */

import { PluginNative } from "@utils/types";



/** Sharing sends the place in this list, so only add new ones at the end. */
export const CONNECTION_TYPES = [
    "roblox", "steam", "spotify", "youtube", "twitch", "tiktok", "instagram", "twitter", "github", "reddit",
    "xbox", "playstation", "epicgames", "riotgames", "battlenet", "bungie", "bluesky", "mastodon", "facebook",
    "crunchyroll", "ebay", "paypal", "amazon-music", "domain"
];

export const robloxProfile = (id: number | string) => `https://www.roblox.com/users/${id}/profile`;

/** Reads what was typed in the link box: a full address, or an id where that is enough. */
export function readLink(type: string, text: string) {
    text = text.trim();
    if (/^\d+$/.test(text)) {
        if (type === "roblox") return robloxProfile(text);
        if (type === "steam") return `https://steamcommunity.com/profiles/${text}`;
    }
    try {
        const url = new URL(/^\w+:/.test(text) ? text : `https://${text}`);
        return url.protocol === "https:" && !url.username && !url.password && url.hostname.includes(".") ? url.href : undefined;
    } catch {
        return;
    }
}

/** The profile page for a name, for sites where that needs no lookup. undefined leaves it to Discord, which already gets it right for the rest. */
export function linkFromName(type: string, name: string): string | undefined {
    const part = encodeURIComponent(name.replace(/^@/, ""));
    switch (type) {
        case "steam": return `https://steamcommunity.com/id/${part}`;
        case "youtube": return `https://www.youtube.com/@${part}`;
        case "bluesky": return `https://bsky.app/profile/${part}${part.includes(".") ? "" : ".bsky.social"}`;
        case "mastodon": {
            const [user, host = "mastodon.social"] = name.replace(/^@/, "").split("@");
            return readLink(type, `${host}/@${encodeURIComponent(user)}`) ?? "";
        }
    }
}

/** The same, but asks Roblox when it has to. "" means there is no page. Throws when Roblox can't be reached. */
export async function findLink(type: string, name: string): Promise<string | undefined> {
    if (type !== "roblox") return linkFromName(type, name);
    const native = typeof VencordNative !== "undefined" && VencordNative.pluginHelpers?.Larp as PluginNative<typeof import("./native")>;
    if (!native || !native.getRobloxId) throw new Error("Enter a Roblox profile link or numeric ID on this client.");
    const id = await native.getRobloxId(name);
    return id ? robloxProfile(id) : "";
}
