// HexCord adaptation of TestCord · src/testcordplugins/goofcordSettings/index.tsx
/*
 * Vencord, a Discord client mod
 * Copyright (c) 2026 Vendicated and contributors
 * SPDX-License-Identifier: GPL-3.0-or-later
 */
import definePlugin, { OptionType } from "@utils/types";
import { definePluginSettings } from "@api/Settings";
let style:HTMLStyleElement|undefined;
function update(){
    if(!style) return;
    style.textContent=[
        settings.store.chat?'[class*="messagesWrapper_"] {contain:paint}':"",
        settings.store.members?'[class*="membersWrap_"] {contain:paint}':""
    ].join("\n");
}
const settings=definePluginSettings({
    chat:{type:OptionType.BOOLEAN,description:"Contain message list painting",default:true,onChange:update},
    members:{type:OptionType.BOOLEAN,description:"Contain member list painting",default:true,onChange:update}
});

export default definePlugin({
    name: "GoofcordSettings",
    description: "Limit repaints while scrolling Discord member and message lists. Configure each surface separately.",
    authors: [{ name: "x2b", id: 0n }, { name: "HexCord", id: 0n }],
    tags: ["Utility"],
    settings,
    start(){style=document.createElement("style");document.head.append(style);update();},
    stop(){style?.remove();style=undefined;}
});
