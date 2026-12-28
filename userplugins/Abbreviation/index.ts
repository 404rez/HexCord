// SPDX-License-Identifier: GPL-3.0-or-later
// Adapted from TestCord by x2b. Copyright 2025 Vendicated and contributors.
import { showToast } from "@webpack/common";
import { definePluginSettings } from "@api/Settings";
import definePlugin, { OptionType } from "@utils/types";
import { composer } from "../../prismdock/composer";

const settings = definePluginSettings({
    shortcuts: {
        type: OptionType.STRING,
        description: 'Separate shortcuts with |. Later entries override earlier ones.',
        default: "brb=be right back|btw=by the way|afk=away from keyboard|thx=thanks|idk=I don't know"
    },
    caseSensitive: {
        type: OptionType.BOOLEAN,
        description: 'Require matching capitalization.',
        default: false
    },
    notify: {
        type: OptionType.BOOLEAN,
        description: 'Show the number of shortcuts expanded.',
        default: false
    }
});

export default definePlugin({
    name: "Abbreviation",
    description: "Expand whole-word shortcuts in outgoing prose while preserving links and code.",
    authors: [{ name: "HexCord", id: 0n }],
    tags: ["Chat", "Utility"],
    dependencies: ["MessageEventsAPI"],
    settings,
    ...composer("expand", text => {
        const { shortcuts, caseSensitive, notify } = settings.store;
        const normalize = (s: string) => caseSensitive ? s : s.toLowerCase();
        const dictionary = new Map<string, string>();
        for (const pair of shortcuts.split("|")) {
            const [key, ...rest] = pair.split("=");
            const value = rest.join("=").trim();
            if (key.trim() && value && !/@(?:everyone|here)|<@/i.test(value))
                dictionary.set(normalize(key.trim()), value);
        }
        let count = 0;
        const result = text.replace(/\x60{3}[\s\S]*?(?:\x60{3}|$)|\x60[^\x60]*(?:\x60|$)|<[^>\n]*>|(?:https?:\/\/|www\.)\S+|\S+@\S+|:[\w-]+:|([\p{L}\p{N}\p{M}_]+)/giu,
            (token, word?: string) => {
                const value = word && dictionary.get(normalize(word));
                if (!value) return token;
                count++;
                return value;
            });
        if (notify && count) showToast({ text: "Shortcuts expanded: " + count });
        return result;
    })
});
