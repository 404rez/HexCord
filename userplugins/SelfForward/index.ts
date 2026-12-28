/*
 * Vencord, a Discord client mod
 * Copyright (c) 2025 Vendicated and contributors
 * SPDX-License-Identifier: GPL-3.0-or-later
 */

import definePlugin from "@utils/types";

// Adapted for HexCord from TestCord / src/testcordplugins/selfForward/index.ts
export default definePlugin({
    name: "SelfForward",
    description: "Include the current channel in the normal forwarding picker.",
    tags: ["Utility"],
    authors: [{ name: "VillainsRule", id: 0n }],
    patches: [
        {
            find: ".getChannelHistory(),",
            replacement: [{
                match: /\[\i\.id\]/,
                replace: "[]"
            }]
        }
    ]
});
