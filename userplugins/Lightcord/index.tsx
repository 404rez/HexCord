/*
 * Nightcord, a Discord client mod
 * Copyright (c) 2026 Vendicated and contributors
 * SPDX-License-Identifier: GPL-3.0-or-later
 */
// HexCord adaptation of nightcord Lightcord.
import definePlugin, { OptionType } from "@utils/types";
import { definePluginSettings } from "@api/Settings";
let sheet: HTMLStyleElement | undefined;
const toggle = (description: string, value = true) => ({ type: OptionType.BOOLEAN as const, description, default: value, onChange: render });
const settings = definePluginSettings({

    active: toggle("Hide Active Now on Friends"),
    activities: toggle("Hide member activities"),
    reactions: toggle("Disable reaction effects"),
    sounds: toggle("Hide soundboard wave effects"),
    discovery: toggle("Hide the Discovery shortcut", false),
    boost: toggle("Hide server boost progress", false)

});
function render() {
    if (!sheet) return;
    const s = settings.store;

    sheet.textContent = [
        s.active && '[class*="nowPlayingColumn_"]{display:none!important}',
        s.activities && '[class*="membersWrap_"] :is([class*="activity_"],[class*="membersGroup_"]:has([class*="activity"])) {display:none!important}',
        s.reactions && '[class*="reaction_"] :is([class*="effects_"],[class*="burstGlow_"],[class*="burstParticles_"]){display:none!important}',
        s.sounds && '[class*="soundboard"] :is([class*="waveform_"],[class*="soundAnimation_"]){display:none!important}',
        s.discovery && '[data-list-item-id="guildsnav___guild-discover-button"],nav a[href="/discovery"]{display:none!important}',
        s.boost && '[class*="sidebar_"] :is([class*="boostProgress_"],[class*="premiumProgressBar_"]){display:none!important}'
    ].filter(Boolean).join("\n");

}

export default definePlugin({
    name: "Lightcord",
    description: "Simplify the friends view, member activities, reaction effects, soundboard animation and discovery controls.",
    authors: [{ name: "Nightcord", id: 0n }, { name: "HexCord", id: 0n }],
    tags: ["Appearance"],
    settings,
    start() { sheet ??= document.createElement("style"); document.head.append(sheet); render(); },
    stop() { sheet?.remove(); sheet = undefined; }
});
