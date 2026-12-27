/*
 * Vencord, a Discord client mod
 * Copyright (c) 2025 Vendicated and contributors
 * SPDX-License-Identifier: GPL-3.0-or-later
 */
// Adapted for HexCord from Equicord · src/equicordplugins/alwaysExpandProfiles/index.ts
import definePlugin from "@utils/types";

export default definePlugin({
    name: "AlwaysExpandProfiles",
    description: "Always expands profile popouts to the full modal",
    authors: [{ name: "thororen", id: 0n }],
    tags: ["Utility"],
    patches: [
        {
            find: '"view-profile"',
            replacement: {
                match: /function (\i)\(\i?\)\{.{0,45}\(0,\i\.openUserProfileModal.{0,300}(?=return)/,
                replace: "$&return $1();"
            },
            all: true
        },
    ],
});
