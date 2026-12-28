/*
 * Vencord, a Discord client mod
 * Copyright (c) 2026 Vendicated and contributors
 * SPDX-License-Identifier: GPL-3.0-or-later
 */
// HexCord adaptation of TestCord StreamEnhancer.
import definePlugin, { OptionType } from "@utils/types";
import { definePluginSettings } from "@api/Settings";
import { Button } from "@components/Button";
const slider = (description: string, markers: number[], value = 100) => ({
    type: OptionType.SLIDER as const, description, markers, default: value, onChange: render
});
const settings = definePluginSettings({
    fit: { type: OptionType.SELECT, description: "Fit mode", options: [
        { label: "Fit", value: "contain", default: true }, { label: "Fill", value: "cover" }, { label: "Stretch", value: "fill" }
    ], onChange: render },
    zoom: slider("Crop (%)", [100, 110, 125, 150, 175, 200]),
    brightness: slider("Brightness (%)", [50, 75, 100, 115, 130, 150, 175]),
    contrast: slider("Contrast (%)", [50, 75, 100, 125, 150, 175]),
    saturation: slider("Saturation (%)", [0, 50, 100, 125, 150, 200]),
    hue: slider("Hue rotation (degrees)", [-180, -90, 0, 90, 180], 0),
    reset: { type: OptionType.COMPONENT, component: () => <Button onClick={() => {
        Object.assign(settings.store, { fit: "contain", zoom: 100, brightness: 100, contrast: 100, saturation: 100, hue: 0 });
        render();
    }}>Reset viewing controls</Button> }
});
let style: HTMLStyleElement | undefined;
function render() {
    if (!style) return;
    const { fit, zoom, brightness, contrast, saturation, hue } = settings.store;
    const mode = fit === "cover" || fit === "fill" ? fit : "contain";
    const crop = Math.max(100, Math.min(200, zoom)) / 100;
    style.textContent = '#app-mount :is([class*="videoTile"],[class*="tile_"],[class*="callContainer_"],[class*="pictureInPicture_"]) video:not([src]){' +
        "object-fit:" + mode + "!important;scale:" + crop + ";clip-path:inset(" + (50 - 50 / crop) + "%);" +
        "filter:brightness(" + Number(brightness) + "%) contrast(" + Number(contrast) + "%) saturate(" +
        Number(saturation) + "%) hue-rotate(" + Number(hue) + "deg)!important}";
}

export default definePlugin({
    name: "StreamEnhancer",
    description: "Adjust how live streams and cameras look on your screen. Change fit, crop, brightness, contrast and color locally.",
    authors: [{ name: "omaw, DavidHiFi and sirphantom89", id: 0n }, { name: "HexCord", id: 0n }],
    tags: ["Voice"],
    settings,
    start() { style ??= document.createElement("style"); document.head.append(style); render(); },
    stop() { style?.remove(); style = undefined; }
});
