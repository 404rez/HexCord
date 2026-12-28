// HexCord adaptation of Endcord · src/plugins/discordDevBanner/index.tsx
/*
 * Endcord, a Discord client mod
 * Copyright (c) 2025 Vendicated and contributors
 * SPDX-License-Identifier: GPL-3.0-or-later
 */


import definePlugin from "@utils/types";


export default definePlugin({
    name: "DiscordDevBanner",
    description: "Enables Discord's developer banner, which shows the build ID",
    tags: ["Appearance", "Console", "Developers"],
    authors: [{ name: "rootpoi", id: 0n }, { name: "kraethis", id: 0n }],
    patches: [
        {
            find: '"isHideDevBanner"',
            replacement: [
                {
                    match: '"staging"===window.GLOBAL_ENV.RELEASE_CHANNEL',
                    replace: "true"
                }
            ]
        }
    ]
});
