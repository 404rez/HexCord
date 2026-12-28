/*
 * Vencord, a Discord client mod
 * Copyright (c) 2025 Vendicated and contributors
 * SPDX-License-Identifier: GPL-3.0-or-later
 */
// HexCord adaptation of Equicord · src/equicordplugins/messageNotifier/index.ts
import definePlugin, { OptionType } from "@utils/types";
import { definePluginSettings } from "@api/Settings";
import { inspect, notify, resetAlerts } from "../../prismdock/alerts09";

const settings = definePluginSettings({
    users: {
        type: OptionType.STRING, default: "", description: "User IDs separated by commas",
        isValid: (value: string) => !value || value.split(",").every(id => /^\d{15,20}$/.test(id.trim())) || "Enter numeric Discord IDs."
    }
});

export default definePlugin({
    name: "MessageNotifier",
    description: "Get a notification for messages from selected user IDs outside the current channel.",
    authors: [{ name: "cassie and mochienya", id: 0n }, { name: "HexCord", id: 0n }],
    tags: ["Notifications"],
    settings,
    flux: {
        MESSAGE_CREATE({ message }) {
            if (!settings.store.users || !message?.author ||
                !settings.store.users.split(",").some(id => id.trim() === message.author.id)) return;
            const hit = inspect(message);
            if (hit) notify(hit, message.author.username + " sent a message");
        },
        LOGOUT: resetAlerts
    }
});
