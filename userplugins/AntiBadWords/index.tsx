// SPDX-License-Identifier: GPL-3.0-or-later
// Based on Argon / AntiBadWords by Zarak. Copyright 2024–2026 Vendicated and contributors.
import { definePluginSettings } from "@api/Settings";
import definePlugin, { OptionType } from "@utils/types";
import managedStyle from "./style.css?managed";
import { UserStore } from "@webpack/common";

const settings = definePluginSettings({
    words: { type: OptionType.STRING, description: "Comma-separated words to mask. Use a final * for prefix matches.", default: "idiot*,stupid,dumb" },
    full: { type: OptionType.BOOLEAN, description: "Redact the entire message text when matched.", default: false },
    similar: { type: OptionType.BOOLEAN, description: "Recognize substitutions such as 0 for o or 1 for i.", default: true }
});
function normalize(value: string) {
    const word = value.toLowerCase();
    return settings.store.similar ? word.replaceAll("0", "o").replaceAll("1", "i") : word;
}

export default definePlugin({
    name: "AntiBadWords",
    description: "Mask selected words inside incoming plain-text messages or redact the whole text locally.",
    authors: [{ name: "Zarak", id: 0n }],
    tags: ["Chat", "Utility"],
    dependencies: ["MessageAccessoriesAPI"],
    settings,
    managedStyle,
    renderMessageAccessory({ message }) {
        const { words, full } = settings.use(["words", "full", "similar"]);
        if (!message?.content || message.blocked || message.author.id === UserStore.getCurrentUser()?.id || /[\x60<>]|https?:|www\.|\|\|/i.test(message.content)) return null;
        const list = normalize(words).split(",").map(w => w.trim()).filter(w => !!w && w !== "*").slice(0, 100);
        const copy = message.content.replace(/[\p{L}\p{M}\d]+/gu, (word: string) => {
            const value = normalize(word);
            const hit = list.some(w => w.endsWith("*") ? value.startsWith(w.slice(0, -1)) : value === w);
            return hit ? "#".repeat(word.length) : word;
        });
        if (copy === message.content) return null;
        return <span className="hc-masked-text" title="Local word filter">{full ? "Message text hidden" : copy}</span>;
    }
});
