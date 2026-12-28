// HexCord adaptation of Equicord · src/equicordplugins/equicordHelper/index.tsx
/*
 * Vencord, a Discord client mod
 * Copyright (c) 2025 Vendicated and contributors
 * SPDX-License-Identifier: GPL-3.0-or-later
 */
import definePlugin, { OptionType } from "@utils/types";
import { definePluginSettings } from "@api/Settings";
const settings=definePluginSettings({
    stream:{type:OptionType.BOOLEAN,description:"Handle unknown stream options",default:true,restartNeeded:true},
    gif:{type:OptionType.BOOLEAN,description:"Provide the full GIF object in picker menus",default:false,restartNeeded:true}
});

export default definePlugin({
    name: "EquicordHelper",
    description: "Keep the stream settings panel usable with nonstandard resolutions or frame rates and pass complete GIF context to menus.",
    authors: [{ name: "thororen, nyx, Naibuu", id: 0n }, { name: "HexCord", id: 0n }],
    tags: ["Utility"],
    settings,
    patches:[
        // Fixes Unknown Resolution/FPS Crashing
        {
            find: "Unknown resolution:",
            predicate:()=>settings.store.stream,
            replacement: [
                {
                    match: /throw Error\(`Unknown resolution: \$\{(\i)\}`\)/,
                    replace: "return $1;"
                },
                {
                    match: /throw Error\(`Unknown frame rate: \$\{(\i)\}`\)/,
                    replace: "return $1;"
                }
            ]
        },
        // gif-picker context menu doesnt get full context so give it
        {
            find: "renderEmptyFavorite",
            predicate:()=>settings.store.gif,
            replacement: [
                {
                    match: /(?<=handleContextMenu.{0,400})gif:(\i)\}/,
                    replace: "gif:$1, ...$1}"
                }
            ]
        },
        // then use the passed full context in the context menu
        {
            find: '"gif-picker"',
            predicate:()=>settings.store.gif,
            replacement: [
                {
                    match: /link:\i\.url\}\)/g,
                    replace: "...arguments[0].gif,$&"
                },
            ]
        },
    ]
});
