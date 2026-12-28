// HexCord adaptation of Kittycord · src/plugins/appleMusic.desktop/index.tsx
/*
 * Vencord, a Discord client mod
 * Copyright (c) 2024 Vendicated and contributors
 * SPDX-License-Identifier: GPL-3.0-or-later
 */
import definePlugin, { OptionType } from "@utils/types";
import { definePluginSettings } from "@api/Settings";
import { player } from "../MusicControls/sessions";
const settings=definePluginSettings({
    artist:{type:OptionType.BOOLEAN,default:true,description:"Show artist"},
    album:{type:OptionType.BOOLEAN,default:false,description:"Show album"},
    listen:{type:OptionType.BOOLEAN,default:true,description:"Show as listening instead of playing"},
    interval:{type:OptionType.SLIDER,markers:[3,5,10],default:5,stickToMarkers:true,description:"Refresh interval in seconds"}
});
const session=player("AppleMusicRichPresence","1239490006054207550","Apple Music",()=>settings.store);

export default definePlugin({
    name: "AppleMusicRichPresence",
    description: "Share playing Apple Music titles as Discord activity from a named Windows app session.",
    tags: ["Activity", "Media"],
    authors: [{ name: "RyanCaoDev", id: 0n }, { name: "HexCord", id: 0n }],
    settings,
    start:session.start,
    stop:session.stop,
    flux:{LOGOUT:session.stop,CONNECTION_OPEN:session.start},
    toolboxActions:{"Refresh Apple Music session":session.start},
});
