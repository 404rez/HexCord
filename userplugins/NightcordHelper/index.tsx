// HexCord adaptation of nightcord · src/nightcordplugins/equicordHelper/index.tsx
/*
 * Nightcord, a Discord client mod
 * Copyright (c) 2025 Vendicated and contributors
 * SPDX-License-Identifier: GPL-3.0-or-later
 */
import definePlugin, { OptionType } from "@utils/types";
import { definePluginSettings } from "@api/Settings";
const settings=definePluginSettings({
    bullets:{type:OptionType.BOOLEAN,default:true,description:"Escape Markdown list markers in outgoing plain text"},
    members:{type:OptionType.BOOLEAN,default:false,description:"Hide the activity section above members",restartNeeded:true},
    buttons:{type:OptionType.BOOLEAN,default:false,description:"Show your own rich presence buttons",restartNeeded:true}
});
export function escapeLists(text:string){
    let fence=false;
    return text.split("\n").map(line=>{
        if(/^\s*\x60{3}/.test(line)){fence=!fence;return line;}
        return fence?line:line.replace(/^(\s*)([*+-])(?=\s)/,"$1\\$2");
    }).join("\n");
}

export default definePlugin({
    name: "NightcordHelper",
    description: "Escape unwanted Markdown bullets, hide member activity suggestions or display your own activity buttons.",
    authors: [{ name: "thororen, nyx, Naibuu, keircn, SerStars and mart", id: 0n }, { name: "HexCord", id: 0n }],
    tags: ["Chat"],
    settings,dependencies:["MessageEventsAPI"],
    onBeforeMessageSend(_,msg){
        if(settings.store.bullets&&msg.content)msg.content=escapeLists(msg.content);
    },
    patches:[
        {find:".MEMBERLIST_CONTENT_FEED_TOGGLED,",predicate:()=>settings.store.members,
            replacement:{match:/null==\i\|\|/,replace:"true||$&"}},
        {find:".USER_PROFILE_ACTIVITY_BUTTONS),",predicate:()=>settings.store.buttons,
            replacement:{match:/\.getId\(\)===\i\.id/,replace:"$& && false"}}
    ]
});
