// HexCord adaptation of Illegalcord · src/illegalcordplugins/NightcordPort/index.tsx
/*
 * Vencord, a Discord client mod
 * Copyright (c) 2026 Vendicated and contributors
 * SPDX-License-Identifier: GPL-3.0-or-later
 */
import definePlugin, { OptionType } from "@utils/types";
import { definePluginSettings } from "@api/Settings";
let active=false;
function refresh(all:boolean){
    if(active) document.documentElement.dataset.hcOrigins=all?"all":"two";
}
const settings=definePluginSettings({
    all:{type:OptionType.BOOLEAN,default:false,description:"Show all mapped plugin families",onChange:refresh}
});

export default definePlugin({
    name: "NightcordPort",
    description: "Show source project labels on plugin cards for Nightcord and TestCord or all mapped ports.",
    authors: [{ name: "irritably", id: 0n }, { name: "HexCord", id: 0n }],
    tags: ["Developers"],
    settings,
    start(){active=true;refresh(settings.store.all);},
    stop(){active=false;delete document.documentElement.dataset.hcOrigins;}
});
