// SPDX-License-Identifier: GPL-3.0-or-later
// Based on Illegalcord / SendTrail by clrxxo. Copyright 2024–2026 Vendicated and contributors.
import { definePluginSettings } from "@api/Settings";
import definePlugin, { OptionType } from "@utils/types";
import { ChannelStore, MessageStore, NavigationRouter, UserStore } from "@webpack/common";
import { searchDialog } from "../CommandPalette/search";

const settings = definePluginSettings({
    limit: { type: OptionType.NUMBER, description: "Maximum number of message references in memory (10–500).", default: 100 },
    direct: { type: OptionType.BOOLEAN, description: "Include DMs.", default: false }
});
const trail = new Map<string, { channel: string; owner: string; }>();

export function search(query: string) {
    const owner = UserStore.getCurrentUser()?.id;
    const rows: { label: string; detail: string; run(): void; }[] = [];
    for (const [id, ref] of [...trail].reverse()) {
        if (owner !== ref.owner) continue;
        const channel = ChannelStore.getChannel(ref.channel);
        if (!channel || !channel.guild_id && !settings.store.direct) continue;
        const m = MessageStore.getMessage(channel.id, id);
        const label = (channel.name || "DM") + " · " + new Date(Number(BigInt(id) >> 22n) + 1420070400000).toLocaleString();
        const detail = m ? m.content?.replace(/\|\|.*?\|\|/gs, "[spoiler]").slice(0, 160) || "Attachment or embed" : "Message not loaded";
        if (!(label + " " + detail).toLowerCase().includes(query.toLowerCase())) continue;
        rows.push({ label, detail, run() {
            if (owner === UserStore.getCurrentUser()?.id)
                NavigationRouter.transitionTo("/channels/" + (channel.guild_id || "@me") + "/" + channel.id + "/" + id);
        } });
        if (rows.length === 30) break;
    }
    return rows;
}
const dialog = searchDialog("Recent sent messages", "T", "Only messages sent since enabling. Disable to clear the list.", search);

export default definePlugin({
    name: "SendTrail",
    description: "Search your own new messages from this session with Alt+Shift+T and jump back to them.",
    authors: [{ name: "clrxxo", id: 0n }],
    tags: ["Chat", "Utility"],
    settings,
    ...dialog,
    stop() { dialog.stop(); trail.clear(); },
    flux: {
        MESSAGE_CREATE({ message, optimistic }) {
            const owner = UserStore.getCurrentUser()?.id;
            if (!owner || optimistic || message?.author?.id !== owner || message.webhook_id || !/^\d+$/.test(message.id)) return;
            const channel = ChannelStore.getChannel(message.channel_id);
            if (!channel || !channel.guild_id && !settings.store.direct) return;
            trail.set(message.id, { owner, channel: channel.id });
            while (trail.size > Math.max(10, Math.min(500, settings.store.limit || 100))) trail.delete(trail.keys().next().value!);
        },
        MESSAGE_DELETE({ id }) { trail.delete(id); },
        MESSAGE_DELETE_BULK({ ids }) { ids.forEach(id => trail.delete(id)); },
        LOGOUT() { trail.clear(); }
    }
});
