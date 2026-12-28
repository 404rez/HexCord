// SPDX-License-Identifier: GPL-3.0-or-later
// Based on Equicord / BlockKeywords by catcraft, secp192k1. Copyright 2024–2026 Vendicated and contributors.
import { definePluginSettings } from "@api/Settings";
import definePlugin, { OptionType } from "@utils/types";
import managedStyle from "./style.css?managed";

const settings = definePluginSettings({
    words: {
        type: OptionType.STRING,
        description: "Comma-separated words and phrases. Matching hides chat rows, not notifications.",
        default: ""
    },
    caseSensitive: { type: OptionType.BOOLEAN, description: "Require matching capitalization.", default: false },
    wholeWords: { type: OptionType.BOOLEAN, description: "Match whole words only.", default: true },
    embeds: { type: OptionType.BOOLEAN, description: "Check embedded titles and descriptions.", default: true }
});

let cachedKey = "";
let regex: RegExp | undefined;

function matcher() {
    const { words, caseSensitive, wholeWords } = settings.store;
    const key = JSON.stringify([words, caseSensitive, wholeWords]);
    if (key !== cachedKey) {
        const list = words.split(",").map(w => w.trim()).filter(Boolean)
            .map(w => w.replace(/[.*+?^\x24{}()|[\]\\]/g, "\\$&"));
        const letter = "[\\p{L}\\p{M}\\p{N}_]";
        const pattern = "(?:" + list.join("|") + ")";
        regex = list.length ? new RegExp(wholeWords ? "(?<!" + letter + ")" + pattern + "(?!" + letter + ")" : pattern, caseSensitive ? "u" : "iu") : undefined;
        cachedKey = key;
    }
    return regex;
}

export default definePlugin({
    name: "BlockKeywords",
    description: "Hide chat rows with matching words or phrases in text and embed titles or descriptions.",
    authors: [{ name: "catcraft, secp192k1", id: 0n }],
    tags: ["Chat", "Privacy"],
    dependencies: ["MessageAccessoriesAPI"],
    settings,
    managedStyle,
    renderMessageAccessory({ message }) {
        settings.use(["words", "caseSensitive", "wholeWords", "embeds"]);
        const match = matcher();
        if (!message || !match) return null;
        const test = (s?: string) => !!s && match.test(s);
        const hit = test(message.content) || (settings.store.embeds && message.embeds?.some(
            (e: Record<string, string>) => test(e.rawDescription) || test(e.rawTitle) || test(e.description) || test(e.title)
        ));
        return hit ? <span hidden className="hc-keyword-hidden" /> : null;
    },
    stop() { cachedKey = ""; regex = undefined; }
});
