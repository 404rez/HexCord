/*
 * Vencord, a Discord client mod
 * Copyright (c) 2026 Vendicated and contributors
 * SPDX-License-Identifier: GPL-3.0-or-later
 */
// Adapted for HexCord from TestCord · src/testcordplugins/ClickableMentions/index.tsx
import definePlugin from "@utils/types";

export default definePlugin({
    name: "ClickableMentions",
    description: "Open a user popout by clicking a user mention in the unsent message composer.",
    authors: [{ name: "DevilBro", id: 0n }],
    tags: ["Utility"],
    patches: [
        {
            // Current Discord renders composer mentions as a non-selectable Slate leaf.
            // The leaf's mouse handlers swallow the click before its existing user popout can open.
            find: "preventSelection:!0",
            replacement: {
                match: /(case"userMention":.{0,100}?preventSelection:)!0/,
                replace: "$1!1"
            }
        }
    ]
});
