/*
 * Vencord, a Discord client mod
 * Copyright (c) 2024 Vendicated and contributors
 * SPDX-License-Identifier: GPL-3.0-or-later
 */
// Adapted for HexCord from Equicord · src/equicordplugins/stopAutoUnread/index.ts
import definePlugin from "@utils/types";

export default definePlugin({
    name: "StopAutoUnread",
    description: "Stops Discord from automatically bumping a channels notification setting to \"All Messages\"",
    authors: [{ name: "SobakinTech", id: 0n }],
    tags: ["Utility"],
    patches: [
        {
            find: "}maybeAutoUpgradeChannel(",
            replacement: {
                match: /maybeAutoUpgradeChannel\(\i\){/,
                replace: "$&return !1;"
            }
        }
    ]
});
