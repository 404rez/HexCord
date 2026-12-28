/*
 * Vencord, a Discord client mod
 * Copyright (c) 2024 Vendicated and contributors
 * SPDX-License-Identifier: GPL-3.0-or-later
 */
// HexCord adaptation of TestCord CustomStreamQuality.
import definePlugin, { OptionType } from "@utils/types";
import { showToast } from "@webpack/common";
import { definePluginSettings } from "@api/Settings";
import { constrain, observe } from "../ScreenFreeze/tracks";
const settings = definePluginSettings({
    height: { type: OptionType.SLIDER, markers: [360, 480, 540, 720, 900, 1080], default: 720, description: "Maximum height" },
    fps: { type: OptionType.SLIDER, markers: [5, 10, 15, 20, 25, 30], default: 20, description: "Maximum frames per second" }
});
let release: (() => void) | undefined;
function failure() { showToast({ text: "Capture settings unsupported by this device" }); }

export default definePlugin({
    name: "CustomStreamQuality",
    description: "Limit the height and frame rate of new browser screen captures to conserve bandwidth.",
    authors: [{ name: "DavidHiFi", id: 0n }, { name: "HexCord", id: 0n }],
    tags: ["Voice"],
    settings,
    start() {
        release ??= observe("getDisplayMedia", t => {
            const { height, frameRate } = t.getSettings();
            return constrain(t, {
                height: { max: Math.min(height || Infinity, settings.store.height) },
                frameRate: { max: Math.min(frameRate || Infinity, settings.store.fps) }
            }, failure);
        });
    },
    stop() { release?.(); release = undefined; }
});
