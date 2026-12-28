/*
 * Equicord adaptation for HexCord
 * Copyright (c) 2024 Vendicated and contributors
 * SPDX-License-Identifier: GPL-3.0-or-later
 */
import { definePluginSettings } from "@api/Settings";
import definePlugin, { OptionType } from "@utils/types";

const settings = definePluginSettings({
    reasons: { type: OptionType.STRING, default: "", description: "Additional reasons separated by |" },
    freeText: { type: OptionType.BOOLEAN, default: false, description: "Open the free-text field by default" }
});

export default definePlugin({
    name: "BetterBanReasons",
    description: "Add custom choices to the ban reason list and optionally start with free text.",
    authors: [{ name: "Inbestigator", id: 0n }, { name: "yonn2222", id: 0n }],
    tags: ["Utility", "Servers"],
    settings,
    patches: [{
        find: "#{intl::BAN_REASON_OPTION_SPAM_ACCOUNT}",
        replacement: [
            {
                match: /(\[\{name:\i\.\i\.\i\(\i\.\i\.\i\),.+?"other"\}\])/,
                replace: "$self.getReasons($1)"
            },
            {
                match: /useState\(null\)(?=.{0,300}targetUserId:)/,
                replace: "useState($self.getDefaultState())"
            }
        ]
    }],
    getDefaultState: () => settings.store.freeText ? 1 : null,
    getReasons(defaults: { name: string; value: string; }[]) {
        const excluded = new Set([...defaults.map(item => item.value), "other"]);
        const list = [...new Set(settings.store.reasons.split("|").map(s => s.trim()))]
            .filter(s => s && !excluded.has(s) && s.length <= 512).slice(0, 15);
        return [...list.map(name => ({ name, value: name })), ...defaults];
    }
});
