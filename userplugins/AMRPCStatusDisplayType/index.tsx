// HexCord adaptation of TestCord · src/testcordplugins/amrpcStatusDisplayType.desktop/index.ts
/*
 * Vencord, a Discord client mod
 * Copyright (c) 2026 Vendicated and contributors
 * SPDX-License-Identifier: GPL-3.0-or-later
 */
import definePlugin, { OptionType } from "@utils/types";
import { definePluginSettings } from "@api/Settings";
import { setDisplay } from "../MusicControls/sessions";
import { showToast } from "@webpack/common";
const settings=definePluginSettings({
    mode:{type:OptionType.SELECT,description:"Member list display",options:[
        {label:"Application",value:0},{label:"Artist",value:1},{label:"Track",value:2,default:true}
    ]},
    notify:{type:OptionType.BOOLEAN,default:false,description:"Notify when Apple Music starts or stops"}
});
let last=false;

export default definePlugin({
    name: "AMRPCStatusDisplayType",
    description: "Show Apple Music artist or track in the member list and optionally notify on playback changes.",
    tags: ["Activity", "Media"],
    authors: [{ name: "x2b", id: 0n }, { name: "HexCord", id: 0n }],
    settings,
    dependencies:["AppleMusicRichPresence"],
    start(){
        setDisplay(playing=>{
            if(last!==playing&&settings.store.notify)showToast({text:playing?"Apple Music started":"Apple Music stopped"});
            last=playing;
            return settings.store.mode;
        });
    },
    stop(){setDisplay();last=false;}
});
