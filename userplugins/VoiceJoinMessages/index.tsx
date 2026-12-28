/*
 * Equicord adaptation for HexCord
 * Copyright (c) 2024 Vendicated and contributors
 * SPDX-License-Identifier: GPL-3.0-or-later
 */
import { sendBotMessage } from "@api/Commands";
import { definePluginSettings } from "@api/Settings";
import { ChannelStore, PermissionStore, PermissionsBits, RelationshipStore, SelectedChannelStore, UserStore, VoiceStateStore } from "@webpack/common";
import definePlugin, { OptionType } from "@utils/types";

const settings = definePluginSettings({
    allow: { type: OptionType.STRING, default: "", description: "Only these friend IDs, comma separated. Blank allows all friends." },
    ignore: { type: OptionType.STRING, default: "", description: "Skip these friend IDs, comma separated" },
    same: { type: OptionType.BOOLEAN, default: false, description: "Include friends joining your current voice channel" },
    count: { type: OptionType.BOOLEAN, default: true, description: "Include current participant count" }
});

export default definePlugin({
    name: "VoiceJoinMessages",
    description: "Show local notices in existing DMs when friends join visible voice channels.",
    authors: [{ name: "Sqaaakoi", id: 0n }, { name: "thororen", id: 0n }],
    tags: ["Utility", "Shortcuts"],
    settings,
    dependencies: ["CommandsAPI"],
    flux: {
        VOICE_STATE_UPDATES({ voiceStates }) {
            for (const { userId, channelId, oldChannelId } of voiceStates) {
                if (!channelId || oldChannelId || userId === UserStore.getCurrentUser()?.id || !RelationshipStore.isFriend(userId)
                    || RelationshipStore.isBlocked(userId) || !settings.store.same && SelectedChannelStore.getVoiceChannelId() === channelId) continue;
                if (settings.store.ignore.split(/[,\s]+/).includes(userId)
                    || settings.store.allow.trim() && !settings.store.allow.split(/[,\s]+/).includes(userId)) continue;
                const target = ChannelStore.getDMFromUserId(userId);
                const channel = ChannelStore.getChannel(channelId);
                if (!target || !channel?.guild_id || !PermissionStore.can(PermissionsBits.VIEW_CHANNEL, channel)) continue;
                const count = settings.store.count ? " · " + Object.keys(VoiceStateStore.getVoiceStatesForChannel(channelId) ?? {}).length + " in voice" : "";
                sendBotMessage(target, { content: "Your friend joined <#" + channelId + ">" + count });
            }
        }
    }
});
