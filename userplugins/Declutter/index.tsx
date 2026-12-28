/*
 * Vencord, a Discord client mod
 * Copyright (c) 2026 Vendicated and contributors
 * SPDX-License-Identifier: GPL-3.0-or-later
 */
// HexCord adaptation of Equicord Declutter by Leon135, prism, Kyuuhachi and SomeAspy.
import { definePluginSettings } from "@api/Settings";
import definePlugin, { OptionType } from "@utils/types";

const settings = definePluginSettings({
    decor: { type: OptionType.BOOLEAN, default: true, description: "Hide avatar decorations", onChange: render },
    names: { type: OptionType.BOOLEAN, default: true, description: "Hide member list nameplates", onChange: render },
    effects: { type: OptionType.BOOLEAN, default: true, description: "Hide profile animations and frames", onChange: render },
    badges: { type: OptionType.BOOLEAN, default: false, description: "Hide badges in profiles", onChange: render },
    clan: { type: OptionType.BOOLEAN, default: false, description: "Hide primary guild tags", onChange: render },
});

let style: HTMLStyleElement | undefined;

function render() {
    if (!style) return;
    const { decor, names, effects, badges, clan } = settings.store;
    const hide = [
        decor && '[class*="avatarDecoration_"]',
        names && '[class*="nameplate_"]',
        effects && ':is([class*="profileEffects_"],[class*="profileEffect_"],[class*="profileFrame_"])',
        badges && '[class*="userProfile_"] [class*="badges_"]',
        clan && ':is([class*="clanTag_"],[class*="guildTag_"])'
    ].filter(Boolean);
    style.textContent = hide.length ? hide.join(",") + "{display:none!important}" : "";
}

export default definePlugin({
    name: "Declutter",
    description: "Hide profile decorations, nameplates, effects, badges or clan tags independently.",
    authors: [{ name: "Leon135, prism, Kyuuhachi and SomeAspy", id: 0n }, { name: "HexCord", id: 0n }],
    tags: ["Appearance"],
    settings,
    start() {
        style ??= document.head.appendChild(document.createElement("style"));
        render();
    },
    stop() {
        style?.remove();
        style = undefined;
    }
});
