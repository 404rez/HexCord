// SPDX-License-Identifier: GPL-3.0-or-later
// Adapted from TestCord by RoScripter999. Copyright 2026 Vendicated and contributors.
import { definePluginSettings } from "@api/Settings";
import definePlugin, { OptionType } from "@utils/types";
import { composer } from "../../prismdock/composer";

const settings = definePluginSettings({
    rules: {
        type: OptionType.STRING,
        description: 'Separate literal rules with |, e.g. draft=Ready to publish? | confidential=Check audience.',
        default: ""
    },
    caseSensitive: {
        type: OptionType.BOOLEAN,
        description: 'Require matching capitalization.',
        default: false
    }
});

export default definePlugin({
    name: "CustomSendWarnings",
    description: "Ask for confirmation before sending text that matches your warning rules.",
    authors: [{ name: "HexCord", id: 0n }],
    tags: ["Chat", "Privacy"],
    dependencies: ["MessageEventsAPI"],
    settings,
    ...composer("warn", text => {
        const { rules, caseSensitive } = settings.store;
        const normalize = (s: string) => caseSensitive ? s : s.toLowerCase();
        const body = normalize(text);
        const reasons = new Set<string>();
        for (const rule of rules.split("|")) {
            const [match, ...parts] = rule.split("=");
            const needle = normalize(match.trim());
            if (needle && body.includes(needle)) {
                reasons.add(parts.join("=").trim() || "This matches a custom warning rule.");
            }
        }
        return [...reasons].join(" ");
    })
});
