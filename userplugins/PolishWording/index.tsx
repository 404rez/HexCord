// SPDX-License-Identifier: GPL-3.0-or-later
// Based on Argon / PolishWording by Samwich and WKoA. Copyright 2024–2026 Vendicated and contributors.
import { definePluginSettings } from "@api/Settings";
import definePlugin, { OptionType } from "@utils/types";
import { copyToClipboard } from "@utils/clipboard";
import { Menu } from "@webpack/common";

const settings = definePluginSettings({
    apostrophes: { type: OptionType.BOOLEAN, description: "Recognize common missing apostrophes.", default: true },
    capitalize: { type: OptionType.BOOLEAN, description: "Capitalize sentences.", default: true },
    punctuation: { type: OptionType.BOOLEAN, description: "Finish the last sentence with a period.", default: true },
    exceptions: { type: OptionType.STRING, description: "Comma-separated words to leave uncapitalized.", default: "iPhone,macOS,iPad" }
});

const long = new Map([["can't", "cannot"], ["won't", "will not"], ["i'm", "I am"], ["let's", "let us"]]);
for (const verb of ["do", "does", "did", "is", "are", "was", "were", "has", "have", "had", "could", "would", "should"])
    long.set(verb + "n't", verb + " not");
for (const word of ["i", "you", "he", "she", "we", "they"]) {
    const subject = word === "i" ? "I" : word;
    long.set(word + "'ll", subject + " will");
    if (["you", "we", "they"].includes(word)) long.set(word + "'re", subject + " are");
    if (!["he", "she"].includes(word)) long.set(word + "'ve", subject + " have");
}
const bare = new Map([...long].filter(([s]) => !["we're", "we'll", "i'll", "he'll", "she'll", "let's", "won't"].includes(s)).map(([s, v]) => [s.replace("'", ""), v]));

function polish(value: string) {
    const { capitalize, apostrophes, punctuation, exceptions } = settings.store;
    const skip = new Set(exceptions.toLowerCase().split(",").map(s => s.trim()));
    const upper = (word: string) => word[0].toUpperCase() + word.slice(1);
    let result = value.replace(/\b[a-z]+(?:['’][a-z]+)?\b/gi, original => {
        const key = original.toLowerCase().replace("’", "'");
        const expanded = long.get(key) ?? (apostrophes ? bare.get(key) : undefined);
        if (!expanded) return original;
        return original === original.toUpperCase() ? expanded.toUpperCase() : original === upper(original) ? upper(expanded) : expanded;
    });
    if (capitalize) result = result.replace(/(^\s*|[.!?]\s+)([a-z]+)/gi, (_, lead, word) =>
        lead + (skip.has(word.toLowerCase()) ? word : upper(word)));
    return punctuation ? result.replace(/([a-z0-9])(\s*)$/i, "$1.$2") : result;
}

export default definePlugin({
    name: "PolishWording",
    description: "Expand English contractions and polish selected draft text from the composer menu.",
    authors: [{ name: "Samwich and WKoA", id: 0n }],
    tags: ["Chat", "Utility"],
    settings,
    contextMenus: {
        "textarea-context"(children) {
            const text = window.getSelection()?.toString();
            if (!text?.trim() || /https?:|@|[\x60<>]/i.test(text)) return;
            const result = polish(text);
            if (result !== text) children.push(<Menu.MenuItem id="hc-polish" label="Copy polished selection"
                subtext={result.slice(0, 60)} action={() => copyToClipboard(result)} />);
        }
    }
});
