/*
 * Vencord, a Discord client mod
 * Copyright (c) 2024 Vendicated and contributors
 * SPDX-License-Identifier: GPL-3.0-or-later
 */
// HexCord adaptation of Equicord AltKrispSwitch.

import definePlugin from "@utils/types";

export default definePlugin({
    name: "AltKrispSwitch",
    description: "Switch between Krisp and no noise suppression in the voice popout.",
    tags: ["Customisation", "Voice"],
    authors: [{ name: "newwares", id: 0n }],
    patches: [
        {
            find: ",setNoiseCancellation(",
            replacement: {
                match: /(}\),)(.{1,2}\.\i\.dispatch\({type:"AUDIO_SET_NOISE_SUPPRESSION",)/,
                replace: "$1!$self.shouldCancelSuppression(arguments)&&$2"
            }
        }
    ],
    shouldCancelSuppression([enableKrisp, options]) {
        if (options?.section === "Noise Cancellation Popout") {
            if (enableKrisp) {
                return false;
            } else {
                return true;
            }
        }
    }
});
