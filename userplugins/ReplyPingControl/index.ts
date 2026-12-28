/*
 * Vencord, a Discord client mod
 * Copyright (c) 2023 Vendicated, MrDiamond, ant0n, and contributors
 * SPDX-License-Identifier: GPL-3.0-or-later
 */

import { definePluginSettings } from "@api/Settings";
import definePlugin, { OptionType } from "@utils/types";
import { MessageJSON } from "@vencord/discord-types";
import { MessageStore, UserStore } from "@webpack/common";

export const settings = definePluginSettings({
    alwaysPingOnReply: {
        type: OptionType.BOOLEAN,
        description: "Always get pinged when someone replies to your messages",
        default: false,
    },
    replyPingWhitelist: {
        type: OptionType.STRING,
        description: "Comma-separated list of User IDs to always receive reply pings from",
        default: "",
        disabled: () => settings.store.alwaysPingOnReply,
    },
    replyPingBlacklist: {
        type: OptionType.STRING,
        description: "Comma-separated list of User IDs to never receive reply pings from",
        default: "",
    }
});

// Adapted for HexCord from Equicord / src/equicordplugins/replyPingControl/index.ts
export default definePlugin({
    name: "ReplyPingControl",
    description: "Adjust local reply mentions by author when the original message is cached.",
    tags: ["Chat", "Notifications"],
    authors: [{ name: "ant0n, MrDiamond, keircn", id: 0n }],
    settings,

    patches: [{
        find: "_channelMessages",
        replacement: {
            match: /receiveMessage\((\i)\)\{/,
            replace: "$&$self.modifyMentions($1);"
        }
    }],

    modifyMentions(message: MessageJSON) {
        const user = UserStore.getCurrentUser();
        if (!user || !message?.author || message.author.id === user.id || !Array.isArray(message.mentions)) return;

        const repliedMessage = this.getRepliedMessage(message);
        if (!repliedMessage || repliedMessage.author.id !== user.id) return;

        const { replyPingBlacklist, replyPingWhitelist, alwaysPingOnReply } = settings.store;
        const authorId = message.author.id;

        if (replyPingBlacklist && replyPingBlacklist.split(",").some(id => id.trim() === authorId)) {
            message.mentions = message.mentions.filter(mention => mention.id !== user.id);
            return;
        }

        const isWhitelisted = replyPingWhitelist && replyPingWhitelist.split(",").some(id => id.trim() === authorId);

        if (isWhitelisted || alwaysPingOnReply) {
            if (!message.mentions.some(mention => mention.id === user.id)) {
                message.mentions.push(user as any);
            }
        }
    },

    getRepliedMessage(message: MessageJSON) {
        const ref = message.message_reference;
        return ref?.channel_id && ref.message_id && MessageStore.getMessage(ref.channel_id, ref.message_id);
    },
});
