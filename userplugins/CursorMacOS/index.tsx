/*
 * Vencord, a Discord client mod
 * Copyright (c) 2026 Vendicated and contributors
 * SPDX-License-Identifier: GPL-3.0-or-later
 */
// HexCord adaptation of TestCord CursorMacOS.
import definePlugin, { OptionType } from "@utils/types";
import { definePluginSettings } from "@api/Settings";
let sheet: HTMLStyleElement | undefined;
const settings = definePluginSettings({
    light: { type: OptionType.BOOLEAN, description: "Light fill with black outline", default: false, onChange: render },
    size: { type: OptionType.SLIDER, markers: [18, 24, 30, 36, 42], default: 24, description: "Height in pixels", onChange: render }
});
function render() {
    if (!sheet) return;
    const { light, size } = settings.store;
    const image = '<svg xmlns="http://www.w3.org/2000/svg" width="' + Number(size) + '" height="' + Number(size) +
        '" viewBox="0 0 24 24"><path stroke-linejoin="round" fill="' + (light ? "white" : "black") + '" stroke="' +
        (light ? "black" : "white") + '" d="M2 1v18l4.7-4.1 3.6 7.6 3.2-1.6-3.5-7.5h6.6Z"/></svg>';
    sheet.textContent = '#app-mount, #app-mount :is(main,section,nav,[class*="scroller_"]){cursor:url("data:image/svg+xml,' +
        encodeURIComponent(image) + '") 2 1,auto}';
}

export default definePlugin({
    name: "CursorMacOS",
    description: "Use a macOS-style pointer within Discord. Pick a light or dark fill and customize its size.",
    authors: [{ name: "Nightcord", id: 0n }, { name: "HexCord", id: 0n }],
    tags: ["Appearance"],
    settings,
    start() { sheet ??= document.createElement("style"); document.head.append(sheet); render(); },
    stop() { sheet?.remove(); sheet = undefined; }
});
