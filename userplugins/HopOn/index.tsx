// HexCord port of Equicord / src/equicordplugins/hopOn/index.tsx
/*
 * Vencord, a Discord client mod
 * Copyright (c) 2023 Vendicated and contributors
 * SPDX-License-Identifier: GPL-3.0-or-later
 */
import definePlugin, { OptionType } from "@utils/types";
import { definePluginSettings } from "@api/Settings";
import { showNotification } from "@api/Notifications";
import { RelationshipStore, SelectedChannelStore, UserStore } from "@webpack/common";

const settings = definePluginSettings({
    phrases: { type: OptionType.STRING, default: "hop on fortnite,hop on fn", description: "Trigger phrases, separated by commas" },
    url: { type: OptionType.STRING, default: "https://www.fortnite.com/", description: "Address to offer on a match" }
});
let last = 0, active = false;
export function match(content: string) {
    if (!settings.store.phrases.split(",").some(s => s.trim() && content.toLowerCase().includes(s.trim().toLowerCase()))) return;
    try {
        const url = new URL(settings.store.url);
        if (url.protocol === "https:" && !url.username && !url.password) return url;
    } catch { return; }
}

export default definePlugin({
    name: "HopOn",
    description: "Offer a configured HTTPS link when a friend sends a matching phrase in your current channel.",
    authors: [{ name: "ImLvna", id: 0n }, { name: "HexCord", id: 0n }],
    tags: ["Friends"],
    settings,
    start() { active = true; },
    stop() { last = 0; active = false; },
    flux: { MESSAGE_CREATE({ message, optimistic }) {
        const id = message?.author?.id;
        if (!id || !message?.content || optimistic || message.author.bot || message.channel_id !== SelectedChannelStore.getChannelId() ||
            !RelationshipStore.isFriend(id) || RelationshipStore.isBlocked(id) || Date.now() - last < 60000) return;
        const url = match(message.content);
        const address = settings.store.url;
        if (!url) return;
        last = Date.now();
        const me = UserStore.getCurrentUser()?.id;
        showNotification({ title: "Hop on", body: "Click to open " + url.host, noPersist: true,
            onClick() {
                if (active && me === UserStore.getCurrentUser()?.id && address === settings.store.url)
                    window.open(url.href, "_blank", "noopener,noreferrer");
            } });
    } }
});
