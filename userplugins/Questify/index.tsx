// HexCord adaptation of OpenCord · src/mallcordplugins/questify/index.tsx
/*
 * Vencord, a Discord client mod
 * Copyright (c) 2026 Vendicated and contributors
 * SPDX-License-Identifier: GPL-3.0-or-later
 */
import definePlugin, { OptionType } from "@utils/types";
import { definePluginSettings } from "@api/Settings";
const settings=definePluginSettings({
    members:{type:OptionType.BOOLEAN,default:true,restartNeeded:true,description:"Hide quest icons beside server members"},
    friends:{type:OptionType.BOOLEAN,default:true,restartNeeded:true,description:"Hide Active Now quest promotions"},
    discovery:{type:OptionType.BOOLEAN,default:false,restartNeeded:true,description:"Hide the Discovery quest tab"},
    badges:{type:OptionType.BOOLEAN,default:false,restartNeeded:true,description:"Hide quest and orb badges on profiles"}
});

export default definePlugin({
    name: "Questify",
    description: "Choose which quest promotions to hide on members, friends, profiles and Discovery. Display only.",
    authors: [{ name: "Etorix", id: 0n }, { name: "HexCord", id: 0n }],
    tags: ["Appearance"],
    settings,
    patches:[
        {find:'("ActivityStatus"),',predicate:()=>settings.store.members,
            replacement:{match:/(,hasQuest:)(?=\i=!1)/,replace:",hcHiddenQuest:"}},
        {find:"\x60application-stream-",predicate:()=>settings.store.friends,
            replacement:{match:/(?<=let{party:\i,onChannelContextMenu:\i,)quest:(\i)/,replace:"hcHiddenQuest:$1=null"}},
        {find:"GLOBAL_DISCOVERY_SIDEBAR},",predicate:()=>settings.store.discovery,
            replacement:{match:/(GLOBAL_DISCOVERY_TABS)\.map/,replace:'$1.filter(tab=>tab!=="quests").map'}},
        {find:".MODAL]:26",predicate:()=>settings.store.badges,
            replacement:{match:/(,\{badges:\i)(?=,displayProfile:\i)/,replace:'$1.filter(badge=>!["quest_completed","orb_profile_badge"].includes(badge.id))'}}
    ]
});
