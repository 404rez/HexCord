/*
 * TestCord adaptation for HexCord
 * Copyright (c) 2026 Vendicated and contributors
 * SPDX-License-Identifier: GPL-3.0-or-later
 */
import { definePluginSettings } from "@api/Settings";
import { ChannelStore, UserStore } from "@webpack/common";
import definePlugin, { OptionType } from "@utils/types";

const settings = definePluginSettings({
    label: { type: OptionType.STRING, default: "Left server", description: "Label on messages from former members" }
});
const left = new Set<string>();
let owner: string | undefined;
function sync() {
    const current = UserStore.getCurrentUser()?.id;
    if (owner !== current) left.clear();
    owner = current;
}

export default definePlugin({
    name: "DeadMembers",
    description: "Mark earlier messages by members observed leaving the current server during this session.",
    authors: [{ name: "Kyuuhachi", id: 0n }],
    tags: ["Utility", "Chat"],
    settings,
    dependencies: ["MessageAccessoriesAPI"],
    flux: {
        GUILD_MEMBER_REMOVE({ guildId, user }) {
            sync();
            if (!guildId || !user?.id) return;
            left.add(guildId + ":" + user.id);
            if (left.size > 2000) left.delete(left.values().next().value!);
        },
        GUILD_MEMBER_ADD({ guildId, user }) {
            if (user?.id) left.delete(guildId + ":" + user.id);
        }
    },
    renderMessageAccessory({ message }) {
        if (!message?.author || message.webhookId || !left.size || owner !== UserStore.getCurrentUser()?.id) return null;
        const guild = ChannelStore.getChannel(message.channel_id)?.guild_id;
        return guild && left.has(guild + ":" + message.author.id)
            ? <span style={{ color: "var(--text-muted)", fontSize: 12 }}>{settings.store.label || "Left server"}</span> : null;
    },
    stop() { left.clear(); owner = undefined; }
});
