/*
 * Vencord, a Discord client mod
 * Copyright (c) 2025 Vendicated and contributors
 * SPDX-License-Identifier: GPL-3.0-or-later
 */
// HexCord adaptation of Equicord · src/equicordplugins/pingNotifications/index.tsx
import definePlugin, { OptionType } from "@utils/types";
import { definePluginSettings } from "@api/Settings";
import { RelationshipStore } from "@webpack/common";
import { inspect, notify, resetAlerts } from "../../prismdock/alerts09";

const settings = definePluginSettings({
    friends: { type: OptionType.BOOLEAN, default: false, description: "Friends in servers" },
    mentions: { type: OptionType.BOOLEAN, default: true, description: "Direct mentions" },
    dms: { type: OptionType.BOOLEAN, default: true, description: "Direct messages and group chats" },
    showInActive: { type: OptionType.BOOLEAN, default: false, description: "Include the current channel" },
    ignoreMuted: { type: OptionType.BOOLEAN, default: true, description: "Skip muted channels and servers" },
    preview: { type: OptionType.BOOLEAN, default: false, description: "Include up to 180 characters in notifications" }
});

export default definePlugin({
    name: "PingNotifications",
    description: "Choose notifications for direct mentions, DMs and friends, with optional text previews.",
    authors: [{ name: "smuki", id: 0n }, { name: "HexCord", id: 0n }],
    tags: ["Notifications"],
    settings,
    flux: {
        MESSAGE_CREATE({ message }) {
            const s = settings.store;
            const hit = inspect(message, s.showInActive, s.ignoreMuted);
            if (!hit) return;
            if ((s.mentions && hit.direct) || (s.dms && hit.dm) ||
                (s.friends && !hit.dm && RelationshipStore.isFriend(message.author.id)))
                notify(hit, message.author.username + (hit.direct ? " mentioned you" : " sent a message"), s.preview);
        },
        LOGOUT: resetAlerts
    }
});
