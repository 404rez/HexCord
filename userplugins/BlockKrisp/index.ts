/*
 * Vencord, a Discord client mod
 * Copyright (c) 2024 Vendicated and contributors
 * SPDX-License-Identifier: GPL-3.0-or-later
 */
// Adapted from Equicord · src/equicordplugins/blockKrisp/index.ts
import definePlugin from "@utils/types";

export default definePlugin({
    name: "BlockKrisp",
    description: "Disable loading Krisp noise cancellation. Restart required.",
    authors: [{ name: "D3SOX", id: 0n }],
    tags: ["Utility"],
    patches: [
        // Block loading modules on Desktop
        {
            find: "Failed to load Krisp module",
            replacement: {
                match: /await \i.\i.ensureModule\("discord_krisp"\)/,
                replace: "throw new Error();$&"
            }
        },
        // Block loading modules on Web
        {
            find: "krisp_browser_models",
            replacement: {
                match: /if\(this._noiseCancellation\)/,
                replace: "if(false)"
            }
        },
        // Set Krisp to not supported
        {
            find: "isNoiseCancellationSupported(){",
            replacement: {
                match: /isNoiseCancellationSupported\(\)\{/,
                replace: "$&return false;"
            }
        }
    ],
});
