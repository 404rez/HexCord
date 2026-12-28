// HexCord adaptation of Kittycord · src/kittycordplugins/customBadges/index.tsx
/*
 * Kittycord, a Discord client mod
 * Copyright (c) 2025 Vendicated and contributors
 * SPDX-License-Identifier: GPL-3.0-or-later
 */
import definePlugin, { OptionType } from "@utils/types";
import { definePluginSettings } from "@api/Settings";
import { addProfileBadge, removeProfileBadge, type ProfileBadge } from "@api/Badges";
import { UserStore } from "@webpack/common";
const settings = definePluginSettings({
    // ClientSideBadges (TestCord, x2b) multi-badge controls, using personal symbols only.
    additional: { type: OptionType.STRING, default:"", description:"Up to five extra local badges, separated by |, using symbol=tooltip" },
    emoji: { type: OptionType.STRING, default:"⭐", description:"Badge emoji or short symbol" },
    title: { type: OptionType.STRING, default:"Personal badge", description:"Tooltip on your profile" }
});

export function extras(value:string){
    return value.split("|").map(entry=>entry.split("=")).filter(([symbol,text])=>symbol.trim()&&text?.trim()).slice(0,5)
        .map(([symbol,text])=>({symbol:Array.from(symbol.trim()).slice(0,6).join(""),text:text.trim().slice(0,70)}));
}
const badge: ProfileBadge = {
        id:"hexcord-local-badge",
        shouldShow: ({ userId }) => userId === UserStore.getCurrentUser()?.id,
        component: () => {
            const { emoji, title, additional } = settings.use(["emoji","title","additional"]);
            return <><span aria-label={title} title={title} style={{ fontSize:18 }}>{Array.from(emoji).slice(0,6).join("")}</span>
                {extras(additional??"").map((b,i)=><span key={i} title={b.text} aria-label={b.text} style={{fontSize:18}}>{b.symbol}</span>)}</>;
        }
    };
export default definePlugin({
    name: "CustomBadges",
    description: "Create a personal profile badge with an emoji and a tooltip, visible locally.",
    authors: [{ name: "Kittycord", id: 0n }, { name: "HexCord", id: 0n }],
    tags: ["Appearance"],
    settings,
    dependencies: ["BadgeAPI"],
    start() { addProfileBadge(badge); },
    stop() { removeProfileBadge(badge); }
});
