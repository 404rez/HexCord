/*
 * Vencord, a Discord client mod
 * Copyright (c) 2025 Vendicated and contributors
 * SPDX-License-Identifier: GPL-3.0-or-later
 */

import definePlugin from "@utils/types";

// Adapted from TestCord · src/testcordplugins/nocompress/index.ts
export default definePlugin({
    name: "DisableCompression",
    description: "Skip automatic WebP conversion for uploaded images.",
    tags: ["Media", "Utility"],
    authors: [{ id: 566409342161780747n, name: "zv_yz" }],

    patches: [
        {
            find: "tryConvertToWebP",
            replacement: {
                match: /static\s+async\s+tryConvertToWebP\([^)]*\)\s*\{/,
                replace: "$&return;"
            }
        }
    ]
});
