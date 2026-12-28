// SPDX-License-Identifier: GPL-3.0-or-later
// Based on Equicord / BetterBackreading by Etorix. Copyright 2026 Vendicated and contributors.
import { definePluginSettings } from "@api/Settings";
import definePlugin, { OptionType } from "@utils/types";

const settings = definePluginSettings({
    distance: { type: OptionType.NUMBER, description: "Distance before requesting messages in pixels (500–3000).", default: 1100 },
    images: { type: OptionType.NUMBER, description: "Image preloading distance in pixels (300–3000).", default: 700 }
});

export default definePlugin({
    name: "BetterBackreading",
    description: "Load chat images and older messages earlier while scrolling through history.",
    authors: [{ name: "Etorix", id: 0n }],
    tags: ["Chat"],
    settings,
    buffer() { return Math.min(3000, Math.max(500, settings.store.distance || 500)); },
    margin() { return Math.min(3000, Math.max(300, settings.store.images || 300)) + "px"; },
    patches: [{
        find: "_lazyLoadTargets",
        replacement: { match: /(?<=rootMargin:)"300px"/, replace: "$self.margin()" }
    }, {
        find: "getOffsetToTriggerLoading(",
        replacement: {
            match: /500(?=;return \i\.hasMoreAfter)|(?<=\i\.hasMoreAfter\?\i-\i-\i-)500/g,
            replace: "$self.buffer()"
        }
    }]
});
