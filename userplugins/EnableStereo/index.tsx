/*
 * Vencord, a Discord client mod
 * Copyright (c) 2024 Vendicated and contributors
 * SPDX-License-Identifier: GPL-3.0-or-later
 */
// HexCord adaptation of OpenCord src/testcordplugins/EnableStereo/index.ts
import definePlugin from "@utils/types";


export default definePlugin({
    name: "EnableStereo",
    description: "Request two-channel Opus in the voice codec list. Requires a stereo input and host support.",
    authors: [{ name: "x2b", id: 0n }, { name: "HexCord", id: 0n }],
    tags: ["Voice"],
    patches: [{
        find: "Audio codecs",
        replacement: {
            match: /channels:1,/,
            replace: 'channels:2,params:{stereo:"1"},'
        }
    }]
});
