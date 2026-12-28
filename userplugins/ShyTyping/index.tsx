/*
 * Vencord, a Discord client mod
 * Copyright (c) 2025 Vendicated and contributors
 * SPDX-License-Identifier: GPL-3.0-or-later
 */

import { definePluginSettings } from "@api/Settings";
import definePlugin, { OptionType } from "@utils/types";
import { ChannelStore, MessageStore, SelectedChannelStore } from "@webpack/common";

const settings = definePluginSettings({
    currentVC: {
        type: OptionType.BOOLEAN,
        description: "Always show you are typing in your current voice channel",
        default: true
    },
    threshold: {
        type: OptionType.NUMBER,
        description: "Last message must be sent in the current channel within the past [threshold] seconds for the typing indicator to be shown",
        default: 300
    },
    thresholdInDms: {
        type: OptionType.NUMBER,
        description: "Threshold above, for DMs and group chats",
        default: 86400
    }
});

// Adapted for HexCord from TestCord / src/testcordplugins/shytyping/index.tsx
export default definePlugin({
    name: "ShyTyping",
    description: "Share typing only after participating recently, with separate server and DM timers.",
    tags: ["Chat", "Privacy"],
    authors: [{ name: "x2b", id: 0n }],
    settings,
    patches: [
        {
            // This patch is intentionally different to the patch used in SilentTyping, so they can be compatible with each other
            find: '"TypingStore"',
            replacement: {
                match: /(TYPING_START_LOCAL:?(?:function)?\s*\(?\s*(\i)\s*\)?\s*(?:=>)?\s*\{)/,
                replace: "$1if(!$self.shouldStartTyping($2?.channelId))return;"
            }
        }
    ],

    shouldStartTyping(channelId?: string): boolean {
        if (!channelId) return true;
        if (settings.store.currentVC && SelectedChannelStore.getVoiceChannelId() === channelId) return true;
        const channel = ChannelStore.getChannel(channelId);
        if (!channel) return true;
        const threshold = Date.now() - (settings.store[channel.isPrivate() ? "thresholdInDms" : "threshold"] * 1000);
        const last = MessageStore.getLastEditableMessage(channelId);
        return !!last && Number(last.timestamp) > threshold;
    }
});
