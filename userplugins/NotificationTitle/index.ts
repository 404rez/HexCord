/*
 * Vencord, a Discord client mod
 * Copyright (c) 2024 Vendicated and contributors
 * SPDX-License-Identifier: GPL-3.0-or-later
 */

import definePlugin from "@utils/types";
import { ChannelStore, GuildStore, RelationshipStore } from "@webpack/common";

// Adapted from Equicord · src/equicordplugins/notificationTitle.discordDesktop/index.tsx
export default definePlugin({
    name: "NotificationTitle",
    description: "Makes desktop notifications more informative",
    tags: ["Appearance", "Notifications"],
    authors: [{ name: "Kyuuhachi", id: 0n }],

    patches: [
        {
            find: '"SystemMessageUtils.stringify(...) could not convert"',
            replacement: {
                match: /{icon:.{0,50}emoji:\i}/,
                replace: "($self.makeTitle($&,...arguments))",
            }
        },
    ],

    makeTitle(result, channel, message, user) {
        // Leave redacted notifications and system events untouched.
        if (typeof result?.title !== "string" || !channel?.id || !user?.id || !message?.author || !result.body) return result;
        const display = (u: { id: string; globalName?: string; global_name?: string; username?: string; }) => RelationshipStore.getNickname(u.id) || u.globalName || u.global_name || u.username;
        const author = display(user);
        if (!author || ![author, user.username, user.globalName].some(n => n && result.title.includes(n))) return result;
        const reply = message.referenced_message?.author;
        const parent = channel.parent_id && ChannelStore.getChannel(channel.parent_id);
        const guild = channel.guild_id && GuildStore.getGuild(channel.guild_id);
        const where = channel.type === 1 ? "" : [
            channel.name && "#" + channel.name, channel.isThread?.() && parent?.name, guild?.name
        ].filter(Boolean).join(" · ");
        const title = reply && display(reply) ? author + " → " + display(reply) : author;
        return { ...result, title: where ? title + " · " + where : title };
    }
});
