/*
 * Vencord, a Discord client mod
 * Copyright (c) 2026 Vendicated and contributors
 * SPDX-License-Identifier: GPL-3.0-or-later
 */
// Adapted for HexCord from Equicord · src/equicordplugins/flattenCopyServerInfo/index.ts
import definePlugin from "@utils/types";

export default definePlugin({
    name: "FlattenCopyServerInfo",
    description: "Moves the Copy Server Info submenu items back into the server context menu.",
    authors: [{ name: "thororen", id: 0n }],
    tags: ["Utility"],
    patches: [
        {
            find: 'id:"copy-server-info"',
            replacement: {
                match: /(?<=\(0,(\i)\.jsxs\)\()\i\.\i(?=,\{id:"copy-server-info")/,
                replace: "$1.Fragment",
            },
        },
    ],
});
