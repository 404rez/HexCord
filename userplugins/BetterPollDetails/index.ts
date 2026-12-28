/*
 * Vencord, a Discord client mod
 * Copyright (c) 2026 Vendicated and contributors
 * SPDX-License-Identifier: GPL-3.0-or-later
 */

import definePlugin from "@utils/types";

// Adapted from Equicord · src/equicordplugins/betterPollDetails/index.ts
export default definePlugin({
    name: "BetterPollDetails",
    description: "Show available vote counts and percentages while voting remains open.",
    authors: [{ name: "lethied", id: 0n }],
    tags: ["Chat", "Utility"],
    patches: [
        {
            group: true,
            find: 'containerStyle:"normal"',
            replacement: [
                {
                    match: /(?<=canRemoveVote:[^,}]*&&[^,}]*,)canShowVoteCounts:\i/,
                    replace: "canShowVoteCounts:true"
                },
                {
                    match: /(?<=secondaryAction:\i,tertiaryAction:)\i/,
                    replace: "void 0"
                }
            ]
        }
    ],
});
