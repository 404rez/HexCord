/*
 * Vencord, a Discord client mod
 * Copyright (c) 2024 Vendicated and contributors*
 * SPDX-License-Identifier: GPL-3.0-or-later
 */
// Adapted from Equicord · src/equicordplugins/disableCameras/index.tsx
import definePlugin from "@utils/types";

export default definePlugin({
    name: "DisableCameras",
    description: "Default your camera to off when joining a call. Check the preview before joining.",
    authors: [{ name: "Joona", id: 0n }],
    tags: ["Utility"],
    patches: [
        {
            find: ".identifyStartTime))",
            replacement: {
                match: /\i\.self_video\|\|!1/g,
                replace: "false"
            },
        }
    ]
});
