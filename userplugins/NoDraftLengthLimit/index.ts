/*
 * Endcord, a Discord client mod
 * Copyright (c) 2026 Vendicated and contributors
 * SPDX-License-Identifier: GPL-3.0-or-later
 */

import definePlugin from "@utils/types";

// Adapted from Endcord · src/plugins/noDraftLengthLimit/index.ts
export default definePlugin({
    name: "NoDraftLengthLimit",
    description: "Keep long local drafts intact. Does not change send limits.",
    tags: ["Chat", "Utility"],
    authors: [{ name: "rootpoi", id: 0n }, { name: "kraethis", id: 0n }, { name: "ewlle", id: 0n }],
    patches: [
        {
            find: "ApplicationLauncherCommand=3",
            replacement: {
                // The limit as a constant, or on Canary the number written where drafts are cut
                match: /(let \i=)\i\(\d+\)\.CS1\+500|(?<=\.length>)\d+(?=&&\(\i=\i\.substr\(0,\d+\)\))/,
                replace: (_, constant) => `${constant ?? ""}Number.MAX_SAFE_INTEGER`
            }
        }
    ]
});
