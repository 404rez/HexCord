/*
 * Endcord, a Discord client mod
 * Copyright (c) 2026 Vendicated and contributors
 * SPDX-License-Identifier: GPL-3.0-or-later
 */
// Adapted for HexCord from Endcord · src/plugins/SortReactions/index.ts
import definePlugin from "@utils/types";

export default definePlugin({
    name: "SortReactions",
    description: "Sorts reactions by count in chat.",
    authors: [{ name: "rootpoi", id: 0n }],
    tags: ["Utility"],
    patches: [
        {
            find: "visibleReactionsCount:",
            replacement: [
                {
                    match: /\{reactions:(\i),(?=message:\i,readOnly:)/,
                    replace: "{reactions:[...$1].sort((a,b)=>b.count-a.count),",
                },
            ],
        },
    ],
});
