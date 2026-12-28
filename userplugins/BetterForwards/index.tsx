// SPDX-License-Identifier: GPL-3.0-or-later
// Based on Argon / BetterForwards by thororen, sadan, nin0dev, VillainsRule, Davri. Copyright 2024–2026 Vendicated and contributors.
import { definePluginSettings } from "@api/Settings";
import definePlugin, { OptionType } from "@utils/types";

const settings = definePluginSettings({
    stay: { type: OptionType.BOOLEAN, description: "Stay here by default. Hold Shift to invert this preference.", default: true }
});

let shift = false;
function update(event: KeyboardEvent) { shift = event.shiftKey; }
function reset() { shift = false; }

export default definePlugin({
    name: "BetterForwards",
    description: "Stay in the original conversation after forwarding, with a Shift override.",
    authors: [{ name: "thororen, sadan, nin0dev, VillainsRule, Davri", id: 0n }],
    tags: ["Chat"],
    settings,
    start() {
        window.addEventListener("keydown", update);
        window.addEventListener("keyup", update);
        window.addEventListener("blur", reset);
    },
    stop() {
        window.removeEventListener("keydown", update);
        window.removeEventListener("keyup", update);
        window.removeEventListener("blur", reset);
        reset();
    },
    shouldTransition(single: boolean) { return single && settings.store.stay === shift; },
    patches: [{
        find: "#{intl::MESSAGE_ACTION_FORWARD_TO}",
        replacement: {
            match: /(?<=transitionToDestination:)(1===\i\.length)(?=,|\})/,
            replace: "$self.shouldTransition($1)"
        }
    }]
});
