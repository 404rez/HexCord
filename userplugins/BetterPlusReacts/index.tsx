// SPDX-License-Identifier: GPL-3.0-or-later
// Based on Equicord / BetterPlusReacts by Joona. Copyright 2024–2026 Vendicated and contributors.
import { ApplicationCommandInputType, findOption, RequiredMessageOption, sendBotMessage } from "@api/Commands";
import definePlugin from "@utils/types";
import { MessageStore, PermissionsBits, PermissionStore, RestAPI, SelectedChannelStore } from "@webpack/common";

export default definePlugin({
    name: "BetterPlusReacts",
    description: "Use /plus with ++ and an emoji to react to the second most recent message.",
    authors: [{ name: "Joona", id: 0n }],
    tags: ["Commands", "Reactions"],
    dependencies: ["CommandsAPI"],
    commands: [{
        name: "plus",
        description: "React by position, e.g. ++👍 for the second latest loaded message.",
        inputType: ApplicationCommandInputType.BUILT_IN,
        options: [RequiredMessageOption],
        async execute(opts, { channel }) {
            const error = (content: string) => { sendBotMessage(channel.id, { content }); };
            if (SelectedChannelStore.getChannelId() !== channel.id ||
                (channel.guild_id && !PermissionStore.can(PermissionsBits.ADD_REACTIONS, channel)))
                return error("Cannot react in this channel.");
            const parts = /^(\+{1,20})\s*(\S{1,64})$/u.exec(findOption(opts, "message", "").trim());
            if (!parts) return error("Enter 1–20 plus signs and one emoji.");
            const custom = /^<a?:(\w{2,32}):(\d{15,21})>$/.exec(parts[2]);
            const emoji = custom ? custom[1] + ":" + custom[2] : parts[2];
            if (!custom && (!/[\p{Extended_Pictographic}\p{Regional_Indicator}]/u.test(emoji)
                || [...new Intl.Segmenter().segment(emoji)].length !== 1)) return error("Enter one emoji.");
            const messages = MessageStore.getMessages(channel.id);
            const target = messages?._array?.at(-parts[1].length);
            if (messages?.hasMoreAfter || !target || target.blocked || !/^\d+$/.test(target.id) || !/^\d+$/.test(channel.id))
                return error("Scroll to the latest messages or choose another position.");
            try {
                await RestAPI.put({ url: "/channels/" + channel.id + "/messages/" + target.id + "/reactions/" + encodeURIComponent(emoji) + "/@me" });
            } catch { error("Reaction failed."); }
        }
    }]
});
