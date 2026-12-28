// SPDX-License-Identifier: GPL-3.0-or-later
// Based on TestCord / GrammarFix by x2b. Copyright 2024–2026 Vendicated and contributors.
import { definePluginSettings } from "@api/Settings";
import definePlugin, { OptionType } from "@utils/types";
import { composer } from "../../prismdock/composer";

const settings = definePluginSettings({
    capitalize: { type: OptionType.BOOLEAN, description: "Capitalize the beginning of each sentence.", default: true },
    exceptions: { type: OptionType.STRING, description: "Words to leave lowercase, separated by commas.", default: "iPhone,iPad,macOS" },
    punctuation: { type: OptionType.BOOLEAN, description: "Add a final period after a letter or digit.", default: false },
    contractions: { type: OptionType.BOOLEAN, description: "Restore apostrophes in common English contractions.", default: true }
});

// Additional unambiguous forms from TestCord Grammar (x2b).
const contractions = new Map("won't he's she's it'll you'd they'd wasn't can't don't isn't aren't haven't hasn't hadn't doesn't didn't shouldn't wouldn't couldn't i'm you're they're that's who's what's there's here's how's where's when's why's let's you'll they'll I've you've we've they've y'all"
    .split(" ").map(s => [s.replace("'", "").toLowerCase(), s]));

function correct(text: string) {
    if (/^\s*[/!>]|https?:\/\/|www\.|[\x60@<>]|:\w+:|\|\|/i.test(text)) return text;
    const { capitalize, exceptions, punctuation, contractions: restore } = settings.store;
    const ignored = new Set(exceptions.toLowerCase().split(",").map(s => s.trim()));
    if (restore) text = text.replace(/\b[a-z]+\b/gi, s => {
        if (ignored.has(s.toLowerCase())) return s;
        const word = contractions.get(s.toLowerCase());
        if (!word) return s;
        if (s === s.toUpperCase()) return word.toUpperCase();
        return s[0] === s[0].toUpperCase() || word === "i'm" ? word[0].toUpperCase() + word.slice(1) : word;
    });
    if (capitalize) text = text.replace(/(^\s*|[.!?]\s+)([\p{L}\p{M}]+)/gu, (_, lead: string, word: string) =>
        lead + (ignored.has(word.toLowerCase()) ? word : word.replace(/^\p{L}/u, c => c.toUpperCase())));
    return punctuation ? text.replace(/([\p{L}\p{N}])(\s*)$/u, "$1.$2") : text;
}

export default definePlugin({
    name: "GrammarFix",
    description: "Correct common contractions, capitalize sentences and optionally add punctuation.",
    authors: [{ name: "x2b", id: 0n }],
    tags: ["Chat", "Utility"],
    settings,
    dependencies: ["MessageEventsAPI"],
    ...composer("grammar", correct)
});
