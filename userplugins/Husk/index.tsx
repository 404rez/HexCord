// SPDX-License-Identifier: GPL-3.0-or-later
// Based on Argon / Husk by nin0dev. Copyright 2024–2026 Vendicated and contributors.
import { definePluginSettings } from "@api/Settings";
import definePlugin, { OptionType } from "@utils/types";
import { ChannelStore, EmojiStore, PermissionsBits, PermissionStore, RestAPI, showToast } from "@webpack/common";

const settings = definePluginSettings({
    name: { type: OptionType.STRING, description: "Emoji name to look for in the current server.", default: "husk" },
    fallback: { type: OptionType.STRING, description: "Fallback emoji ID. Clear to require a local match.", default: "1026532993923293184" },
    preferLocal: { type: OptionType.BOOLEAN, description: "Use the server version first.", default: true }
});
function Icon() { return <span aria-hidden="true">☹</span>; }
const busy = new Set<string>();

export default definePlugin({
    name: "Husk",
    description: "React from the hover bar with a matching server emoji by name or a configured fallback ID.",
    authors: [{ name: "nin0dev", id: 0n }],
    tags: ["Chat", "Reactions"],
    dependencies: ["MessagePopoverAPI"],
    settings,
    messagePopoverButton: {
        icon: Icon,
        render(message) {
            const channel = ChannelStore.getChannel(message.channel_id);
            const { name, preferLocal, fallback } = settings.store;
            if (!channel || !/^\w{2,32}$/.test(name) || !/^\d+$/.test(channel.id) || !/^\d+$/.test(message.id)) return null;
            if (channel.guild_id && !PermissionStore.can(PermissionsBits.ADD_REACTIONS, channel)) return null;
            const local = channel.guild_id && preferLocal ? EmojiStore.getGuildEmoji(channel.guild_id)?.find(emoji => emoji.name === name) : null;
            const id = local?.id ?? fallback;
            if (!/^\d{15,21}$/.test(id)) return null;
            return {
                icon: Icon, message, channel, label: "React with :" + name + ":",
                async onClick() {
                    if (busy.has(message.id)) return;
                    busy.add(message.id);
                    try {
                        await RestAPI.put({ url: "/channels/" + channel.id + "/messages/" + message.id + "/reactions/" + encodeURIComponent(name + ":" + id) + "/@me" });
                    } catch { showToast({ text: "Emoji unavailable or missing permission.", variant: "critical" }); }
                    finally { busy.delete(message.id); }
                }
            };
        }
    }
});
