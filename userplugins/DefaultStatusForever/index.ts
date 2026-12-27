/*
 * Endcord, a Discord client mod
 * Copyright (c) 2026 Vendicated and contributors
 * SPDX-License-Identifier: GPL-3.0-or-later
 */
// Adapted for HexCord from Endcord · src/plugins/defaultStatusForever/index.ts
import definePlugin from "@utils/types";

export default definePlugin({
    name: "DefaultStatusForever",
    description: "Make statuses default to last forever",
    authors: [{ name: "rootpoi, ewlle", id: 0n }],
    tags: ["Utility"],
    patches: [
        {
            // The custom status window starts "Clear after" at Today when no status is set
            find: '"CLEAR_AFTER"',
            replacement: {
                match: /(?<=""===\i\.expiresAtMs\)return \i\.\i\.)TODAY/,
                replace: "DONT_CLEAR"
            }
        }
    ]
});
