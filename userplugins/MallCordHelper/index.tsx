// HexCord adaptation of OpenCord · src/mallcordplugins/mallcordHelper/index.tsx
/*
 * Vencord, a Discord client mod
 * Copyright (c) 2025 Vendicated and contributors
 * SPDX-License-Identifier: GPL-3.0-or-later
 */
import definePlugin, { OptionType } from "@utils/types";
import { definePluginSettings } from "@api/Settings";
const settings=definePluginSettings({
    noModalAnimation:{type:OptionType.BOOLEAN,default:true,restartNeeded:true,description:"Skip modal transitions"},
    disableAdoptTagPrompt:{type:OptionType.BOOLEAN,default:false,restartNeeded:true,description:"Hide tag suggestions"}
});

export default definePlugin({
    name: "MallCordHelper",
    description: "Adjust modal and switch transitions and silence the guild tag suggestion.",
    authors: [{ name: "thororen, nyx, Naibuu", id: 0n }, { name: "HexCord", id: 0n }],
    tags: ["Appearance"],
    settings,
    patches:[
        // Removes Modal Animation
        {
            find: "DURATION_IN:",
            predicate: () => settings.store.noModalAnimation,
            replacement: {
                match: /(DURATION_IN:)300,/,
                replace: "$10,",
            }
        },
        // Removes Modal Animation
        {
            find: '="ABOVE"',
            predicate: () => settings.store.noModalAnimation,
            replacement: {
                match: /\?\?300/,
                replace: "??0",
            }
        },
        // Removes Modal Animation
        {
            find: ".SWITCH_THUMB_BACKGROUND_SELECTED_DEFAULT)",
            predicate: () => settings.store.noModalAnimation,
            replacement: {
                match: /200:300/g,
                replace: "0:0",
            },
        },
        {
            find: "GuildTagAvailableCoachmark",
            replacement: {
                match: /return.{0,200}GUILD_TAG_COACHMARK_ASSET/g,
                replace: "return null;$&"
            },
            predicate: () => settings.store.disableAdoptTagPrompt
        },
    ]
});
