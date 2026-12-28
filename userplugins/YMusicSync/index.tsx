// HexCord adaptation of Illegalcord · src/illegalcordplugins/yMusicSync.desktop/index.tsx
/*
 * Vencord, a Discord client mod
 * Copyright (c) 2026 Vendicated and contributors
 * SPDX-License-Identifier: GPL-3.0-or-later
 */
import definePlugin, { OptionType } from "@utils/types";
import { definePluginSettings } from "@api/Settings";
import { isPluginEnabled } from "@api/PluginManager";
import { player, Controls } from "../MusicControls/sessions";
const settings=definePluginSettings({
    artist:{type:OptionType.BOOLEAN,default:true,description:"Show artist"},
    album:{type:OptionType.BOOLEAN,default:false,description:"Show album"},
    listen:{type:OptionType.BOOLEAN,default:true,description:"Show as listening instead of playing"},
    interval:{type:OptionType.SLIDER,markers:[3,5,10],default:5,stickToMarkers:true,description:"Refresh interval in seconds"}
});
const session=player("YMusicSync","1256145977056821248","Yandex Music",()=>settings.store);

export default definePlugin({
    name: "YMusicSync",
    description: "Share playing Yandex Music titles as Discord activity from a named Windows app session. Includes local playback controls.",
    tags: ["Activity", "Media"],
    authors: [{ name: "diram1x", id: 0n }, { name: "HexCord", id: 0n }],
    settings,
    start:session.start,
    stop:session.stop,
    flux:{LOGOUT:session.stop,CONNECTION_OPEN:session.start},
    toolboxActions:{"Refresh Yandex Music session":session.start},
    settingsAboutComponent:()=>isPluginEnabled("YMusicSync")?<Controls app="YMusicSync"/>:null
});
