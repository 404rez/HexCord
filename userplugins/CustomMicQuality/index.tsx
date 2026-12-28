/*
 * Vencord, a Discord client mod
 * Copyright (c) 2024 Vendicated and contributors
 * SPDX-License-Identifier: GPL-3.0-or-later
 */
// HexCord adaptation of TestCord CustomMicQuality.
import definePlugin, { OptionType } from "@utils/types";
import { showToast } from "@webpack/common";
import { definePluginSettings } from "@api/Settings";
import { constrain, observe } from "../ScreenFreeze/tracks";
const settings = definePluginSettings({
    echoCancellation: { type: OptionType.BOOLEAN, default: true, description: "Suppress echo" },
    noiseSuppression: { type: OptionType.BOOLEAN, default: true, description: "Noise suppression" },
    autoGainControl: { type: OptionType.BOOLEAN, default: false, description: "Automatic gain" },
    stereo: { type: OptionType.BOOLEAN, default: false, description: "Prefer stereo when available" }
});
let release: (() => void) | undefined;
function failure() { showToast({ text: "Capture settings unsupported by this device" }); }

export default definePlugin({
    name: "CustomMicQuality",
    description: "Choose audio processing and channel preferences for new browser microphone sessions.",
    authors: [{ name: "x2b", id: 0n }, { name: "HexCord", id: 0n }],
    tags: ["Voice"],
    settings,
    start() {
        release ??= observe("getUserMedia", t => {
            const { echoCancellation, noiseSuppression, autoGainControl, stereo } = settings.store;
            return constrain(t, { echoCancellation, noiseSuppression, autoGainControl, channelCount: { ideal: stereo ? 2 : 1 } }, failure);
        });
    },
    stop() { release?.(); release = undefined; }
});
