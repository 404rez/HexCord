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
    enabledByDefault: typeof IS_DISCORD_DESKTOP !== "undefined" && IS_DISCORD_DESKTOP
        && typeof location !== "undefined" && location.hostname === "canary.discord.com",
    patches: [{
        find: "getCodecOptions(",
        replacement: {
            match: /(pacsize:960,)channels:1,(?=rate:)/,
            replace: '$1channels:2,params:{stereo:"1"},'
        }
    }]
});
