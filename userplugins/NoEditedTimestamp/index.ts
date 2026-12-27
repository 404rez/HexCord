/*
 * Vencord, a Discord client mod
 * Copyright (c) 2026 Vendicated and contributors
 * SPDX-License-Identifier: GPL-3.0-or-later
 */
// Adapted for HexCord from TestCord · src/testcordplugins/noEditedTimestamp/index.ts
import definePlugin from "@utils/types";

export default definePlugin({
    name: "NoEditedTimestamp",
    description: "Removes the '(edited)' label from all messages globally, not just your own.",
    authors: [{ name: "Sharp", id: 0n }],
    tags: ["Utility"],
    patches: [
        {
            find: "#{intl::MESSAGE_EDITED}",
            replacement: {
                match: /(?<=function \i\(\i\)\{)(?=let\{message:)/,
                replace: "return null;",
            },
        },
    ],
});
