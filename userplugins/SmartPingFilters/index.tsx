// HexCord adaptation of nightcord · src/nightcordplugins/smartPingFilters/index.tsx
/*
 * Nightcord, a Discord client mod
 * Copyright (c) 2026 Vendicated and contributors
 * SPDX-License-Identifier: GPL-3.0-or-later
 */

import { definePluginSettings } from "@api/Settings";
import definePlugin, { OptionType } from "@utils/types";
import { localFilter } from "../../prismdock/filter09";
import { ChannelStore, UserStore } from "@webpack/common";

export const settings = definePluginSettings({
    blockedKeywords: {
        type: OptionType.STRING,
        default: "",
        description: "Keywords to filter (separated by commas)",
    },
    blockedUsers: {
        type: OptionType.STRING,
        default: "",
        description: "User IDs to ignore (separated by commas)",
    },
    blockEveryone: {
        type: OptionType.BOOLEAN,
        default: false,
        description: "Block @everyone and @here pings",
    },
    blockMode: {
        type: OptionType.SELECT,

        description: "Blocking mode",
        options: [
            { label: "Silent (Keep red badge but mute sound)", value: "silent", default: true },
            { label: "Ghost (Completely remove the mention)", value: "ghost" }
        ]
    }
});

export default definePlugin({
    name: "SmartPingFilters",
    description: "Smartly filter pings by keywords or users.",
    authors: [{ name: "Nightcord", id: 0n }],
    settings,
    ...localFilter(event => {
        if (event.type !== "MESSAGE_CREATE" || Object.isFrozen(event)) return;
        const { message } = event;
        const me = UserStore.getCurrentUser()?.id;
        if (!me || !message?.author || message.author.id === me || !ChannelStore.getChannel(message.channel_id)?.guild_id) return;
        const { blockedKeywords, blockedUsers, blockEveryone, blockMode } = settings.store;
        const direct = (user: any) => (user?.id ?? user) === me;
        if (!message.mention_everyone && !message.mention_roles?.length && !message.mentions?.some(direct)) return;
        const text = message.content?.toLowerCase() ?? "";
        if (!(blockEveryone && message.mention_everyone)
            && !blockedUsers.split(",").some(s => s.trim() === message.author.id)
            && !blockedKeywords.split(",").some(s => s.trim() && text.includes(s.trim().toLowerCase()))) return;
        if (blockMode === "ghost") {
            event.message = { ...message, mentions: message.mentions?.filter((u: any) => !direct(u)), mention_roles: [], mention_everyone: false };
        } else {
            event.silent = true;
            event.isPushNotification = false;
            event.message = { ...message, flags: message.flags | 4096 };
        }
    })
});
