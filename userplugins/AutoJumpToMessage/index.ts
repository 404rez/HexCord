/*
 * Vencord, a Discord client mod
 * Copyright (c) 2026 Vendicated and contributors
 * SPDX-License-Identifier: GPL-3.0-or-later
 */

import { definePluginSettings } from "@api/Settings";
import definePlugin, { OptionType } from "@utils/types";
import { ChannelRouter, ChannelStore, UserGuildSettingsStore } from "@webpack/common";

const settings = definePluginSettings({
    onlyWhenUnfocused: {
        type: OptionType.BOOLEAN,
        default: true,
        description: "Only automatically jump to messages when Discord's window is unfocused.",
    },
});

// Adapted from Equicord · src/equicordplugins/autoJumpToMessage/index.ts
export default definePlugin({
    name: "AutoJumpToMessage",
    description: "Open the channel of an incoming notification unless muted. Only while unfocused by default.",
    tags: ["Chat", "Utility"],
    authors: [{ name: "k304", id: 0n }],
    settings,
    flux: {
        RPC_NOTIFICATION_CREATE({ channelId }) {
            const channel = channelId && ChannelStore.getChannel(channelId);
            if (!channel || settings.store.onlyWhenUnfocused && document.hasFocus()
                || UserGuildSettingsStore.isGuildOrCategoryOrChannelMuted(channel.guild_id ?? null, channelId)) return;
            ChannelRouter.transitionToChannel(channelId);
        }
    },
});
