/*
 * Vencord, a Discord client mod
 * Copyright (c) 2025 Vendicated and contributors
 * SPDX-License-Identifier: GPL-3.0-or-later
 */
// HexCord adaptation of TestCord PanelLayout.
import definePlugin, { OptionType } from "@utils/types";
import { definePluginSettings } from "@api/Settings";
import { Button } from "@components/Button";
let sheet: HTMLStyleElement | undefined;
const toggle = (description: string, value = true) => ({ type: OptionType.BOOLEAN as const, description, default: value, onChange: render });
const settings = definePluginSettings({

    icon: { type: OptionType.SLIDER, markers: [14, 16, 18, 20, 24], default: 18, description: "Icon size", onChange: render },
    size: { type: OptionType.SLIDER, markers: [28, 32, 36, 40], default: 32, description: "Button size", onChange: render },
    gap: { type: OptionType.SLIDER, markers: [0, 2, 4, 6, 8], default: 4, description: "Button spacing", onChange: render },
    round: toggle("Round buttons"),
    wrap: toggle("Wrap buttons onto more rows", false),
    activity: toggle("Hide activity launcher", false),
    camera: toggle("Hide start camera control", false)

});
function render() {
    if (!sheet) return;
    const s = settings.store;

    const root = '[class*="panels_"]';
    const group = root + ' :is([class*="buttons_"],[class*="actionButtons_"])';
    const button = group + ' button';
    sheet.textContent = [
        group + "{gap:" + Number(s.gap) + "px!important;flex-wrap:" + (s.wrap ? "wrap" : "nowrap") + "!important}",
        button + "{min-width:" + Number(s.size) + "px!important;height:" + Number(s.size) + "px!important;border-radius:" + (s.round ? "50%" : "6px") + "!important}",
        button + " svg{width:" + Number(s.icon) + "px!important;height:" + Number(s.icon) + "px!important}",
        s.activity && root + ' [aria-label="Start An Activity" i]{display:none!important}',
        s.camera && root + ' [aria-label="Turn On Camera" i]{display:none!important}'
    ].filter(Boolean).join("\n");

}

export default definePlugin({
    name: "PanelLayout",
    description: "Customize sizes, spacing, shape and arrangement of account and call controls.",
    authors: [{ name: "deracul, Aviv, x2b and sirphantom89", id: 0n }, { name: "HexCord", id: 0n }],
    tags: ["Appearance"],
    settings,
    start() { sheet ??= document.createElement("style"); document.head.append(sheet); render(); },
    stop() { sheet?.remove(); sheet = undefined; }
});
