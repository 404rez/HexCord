/*
 * Vencord, a Discord client mod
 * Copyright (c) 2025 Vendicated and contributors
 * SPDX-License-Identifier: GPL-3.0-or-later
 */
// Adapted from Equicord EquibopStreamFixes by creations.
import { definePluginSettings } from "@api/Settings";
import definePlugin, { OptionType } from "@utils/types";

const settings = definePluginSettings({
    bitsPerPixelPct: {
        type: OptionType.SLIDER, default: 8, markers: [4, 6, 8, 10, 12, 16], stickToMarkers: true,
        description: "Target bits per pixel as a percentage. 8 means 0.08 bits per pixel. Applies on the next stream quality change."
    },
    keyframeInterval: {
        type: OptionType.SLIDER, default: 5000, markers: [0, 1000, 2000, 3000, 4000, 5000], stickToMarkers: true,
        description: "Desktop keyframe interval in milliseconds. Zero uses the encoder default."
    },
    preventFramerateReduction: {
        type: OptionType.BOOLEAN, default: false, restartNeeded: true,
        description: "Maintain the selected frame rate while silent. This can increase bandwidth usage."
    }
});

type Size = { width?: number; height?: number; framerate?: number; };
type Quality = { encode?: Size; capture?: Size; bitrateMin?: number; bitrateMax?: number; bitrateTarget?: number; };

function tune(options: Quality) {
    const size = options?.encode ?? options?.capture;
    if (!size) return options;
    const { width, height, framerate } = size;
    const { bitrateMin = 0, bitrateMax } = options;
    const percentage = settings.store.bitsPerPixelPct;
    if (!width || !height || !framerate || !bitrateMax ||
        ![width, height, framerate, bitrateMax, percentage].every(v => Number.isFinite(v) && v > 0) ||
        !Number.isFinite(bitrateMin) || bitrateMin < 0 || bitrateMin > bitrateMax) return options;
    const target = Math.round(width * height * framerate * Math.min(16, percentage) / 100);
    return { ...options, bitrateTarget: Math.min(bitrateMax, Math.max(bitrateMin, target)) };
}

export default definePlugin({
    name: "EquibopStreamFixes",
    description: "Tune Go Live bitrate targets, keyframe timing and idle frame reduction within the current stream limits.",
    authors: [{ name: "creations", id: 0n }, { name: "HexCord", id: 0n }],
    tags: ["Voice"],
    settings,
    tune,
    keyframe() {
        const value = settings.store.keyframeInterval;
        return Number.isInteger(value) && value >= 0 && value <= 5000 ? value : 0;
    },
    patches: [
        {
            find: "this.getDefaultGoliveQuality()",
            replacement: [
                { match: /this\.getDefaultGoliveQuality\(\)/, replace: "$self.tune($&)" },
                { match: /setGoliveQuality\((\i)\)\{/, replace: "$&$1=$self.tune($1);" }
            ]
        },
        {
            find: "}setDesktopEncodingOptions(",
            replacement: { match: /keyframeInterval=0\b/, replace: "keyframeInterval=$self.keyframe()" }
        },
        {
            find: "Reduced framerate after",
            predicate: () => settings.store.preventFramerateReduction,
            replacement: { match: /this\.framerateReductionTimeout=setTimeout/, replace: "this.framerateReductionTimeout=void 0&&setTimeout" }
        }
    ]
});
