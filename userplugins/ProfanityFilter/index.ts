// SPDX-License-Identifier: GPL-3.0-or-later
// Adapted from EvenCord by SirPhantom89 and Nepotaku. Copyright 2025 Vendicated and contributors.
import { definePluginSettings } from "@api/Settings";
import definePlugin, { OptionType } from "@utils/types";
import { composer } from "../../prismdock/composer";

const settings = definePluginSettings({
    words: {
        type: OptionType.STRING,
        description: 'Comma-separated words or phrases. Matches ignore capitalization.',
        default: ""
    },
    duckOnEmpty: {
        type: OptionType.BOOLEAN,
        description: 'Replace a fully removed message with 🦆 instead of cancelling.',
        default: false
    }
});

export default definePlugin({
    name: "ProfanityFilter",
    description: "Remove specified whole words or phrases from outgoing messages.",
    authors: [{ name: "HexCord", id: 0n }],
    tags: ["Chat", "Utility"],
    dependencies: ["MessageEventsAPI"],
    settings,
    ...composer("filter", text => {
        const { words, duckOnEmpty } = settings.store;
        const patterns = words.split(/[,\n]/).map(s => s.trim()).filter(Boolean)
            .sort((a, b) => b.length - a.length)
            .map(s => s.replace(/[.*+?^\x24{}()|[\]\\]/g, "\\$&"));
        if (!patterns.length) return text;
        const word = "[\\p{L}\\p{M}\\p{N}_]";
        const matches = new RegExp("(?<!" + word + ")(?:" + patterns.join("|") + ")(?!" + word + ")", "giu");
        const clean = text.replace(matches, "");
        if (clean === text) return text;
        const result = clean.replace(/[ \t]{2,}/g, " ").replace(/[ \t]+([,.!?;:])/g, "$1").trim();
        return result || (duckOnEmpty ? "🦆" : "");
    })
});
