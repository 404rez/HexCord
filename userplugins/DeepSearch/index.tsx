/*
 * Esharq adaptation for HexCord
 * Copyright (c) 2026 Vendicated and contributors
 * SPDX-License-Identifier: GPL-3.0-or-later
 */
import { definePluginSettings } from "@api/Settings";
import { ChannelStore, MessageStore, NavigationRouter, PermissionsBits, PermissionStore, SelectedChannelStore } from "@webpack/common";
import { Entry, searchDialog } from "../CommandPalette/search";
import definePlugin, { OptionType } from "@utils/types";

const settings = definePluginSettings({
    maxResults: { type: OptionType.NUMBER, description: "Maximum results", min: 5, max: 100, default: 30 }
});
export function results(text: string) {
    const current = ChannelStore.getChannel(SelectedChannelStore.getChannelId());
    if (!text || !current) return [];
    const words = text.toLowerCase().split(/\s+/);
    const channels = current.guild_id && words.some(w => w.startsWith("in:"))
        ? Object.values(ChannelStore.getMutableGuildChannelsForGuild(current.guild_id)) : [current];
    const found: Entry[] = [];
    for (const c of channels) {
        if (c.guild_id && (!PermissionStore.can(PermissionsBits.VIEW_CHANNEL, c) || c.isNSFW())) continue;
        const messages = MessageStore.getMessages(c.id)?._array ?? [];
        for (let i = messages.length - 1; i >= 0; i--) {
            const m = messages[i];
            const content = m.content || "";
            const date = new Date(Number(m.timestamp));
            if (!Number.isFinite(date.getTime())) continue;
            const day = date.toISOString().slice(0, 10);
            if (!words.every(w => {
                if (w.startsWith("from:")) return m.author.username.toLowerCase().includes(w.slice(5)) || m.author.id === w.slice(5);
                if (w.startsWith("in:")) return w === "in:*" || c.name?.toLowerCase().includes(w.slice(3).replace(/^#/, ""));
                if (w.startsWith("after:")) return day >= w.slice(6);
                if (w.startsWith("before:")) return day < w.slice(7);
                if (w === "has:link") return /https?:\/\//i.test(content);
                if (w === "has:file") return !!m.attachments?.length;
                return content.toLowerCase().includes(w);
            })) continue;
            found.push({ label: m.author.username + " · " + (c.name || "Conversation") + " · " + day,
                detail: content.slice(0, 240) || "Attachment",
                run: () => NavigationRouter.transitionTo("/channels/" + (c.guild_id || "@me") + "/" + c.id + "/" + m.id) });
            if (found.length >= settings.store.maxResults) return found;
        }
    }
    return found;
}

export default definePlugin({
    name: "DeepSearch",
    description: "Alt+Shift+S searches loaded messages with text, author, channel, date and media filters.",
    authors: [{ name: "x2b", id: 0n }],
    tags: ["Utility", "Shortcuts"],
    settings,
    ...searchDialog("Search loaded messages", "S", "Current chat or in:channel / in:* for server channels. Try from:name, has:link, has:file, after:YYYY-MM-DD or before:YYYY-MM-DD (UTC).", results)
});
