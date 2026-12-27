/*
 * Vencord, a Discord client mod
 * Copyright (c) 2025 Vendicated and contributors
 * SPDX-License-Identifier: GPL-3.0-or-later
 */
// Adapted from Equicord · src/equicordplugins/noRPC.discordDesktop/index.ts
import definePlugin from "@utils/types";

export default definePlugin({
    name: "NoRPC",
    description: "Disable the desktop RPC server used by connected games and apps.",
    authors: [{ name: "Cyn", id: 0n }],
    tags: ["Utility"],
    patches: [
        {
            find: '.ensureModule("discord_rpc")',
            replacement: {
                match: /\.ensureModule\("discord_rpc"\)\.then\(\(.+?\)}\)}/,
                replace: '.ensureModule("discord_rpc")}',
            },
        },
    ],
});
