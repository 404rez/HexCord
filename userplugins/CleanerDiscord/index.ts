/*
 * Endcord, a Discord client mod
 * Copyright (c) 2026 Vendicated and contributors
 * SPDX-License-Identifier: GPL-3.0-or-later
 */
// HexCord adaptation of Endcord CleanerDiscord by vpg
import { definePluginSettings } from "@api/Settings";
import definePlugin, { OptionType } from "@utils/types";

const settings = definePluginSettings({
    quests: { type: OptionType.BOOLEAN, description: "Hide Quests navigation links", default: true, onChange: render },
    activity: { type: OptionType.BOOLEAN, description: "Hide the Active Now column", default: true, onChange: render },
    boost: { type: OptionType.BOOLEAN, description: "Hide server boost progress and prompts", default: false, onChange: render }
});

let style: HTMLStyleElement | undefined;

function render() {
    if (!style) return;
    const { quests, activity, boost } = settings.store;
    const selectors = [
        quests && ':is([class*="privateChannels_"], [class*="guilds_"]) a:is([href="/quest-home"], [href="/quests"])',
        activity && '[class*="nowPlayingColumn_"]',
        boost && ':is([class*="boostPrompt_"], [class*="premiumProgressBarContainer_"])'
    ].filter(Boolean);
    style.textContent = selectors.length ? selectors.join(",") + "{display:none!important}" : "";
}

export default definePlugin({
    name: "CleanerDiscord",
    description: "Hide Active Now, Quests and server boost prompts independently.",
    authors: [{ name: "vpg", id: 0n }, { name: "HexCord", id: 0n }],
    tags: ["Appearance","Customisation"],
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
