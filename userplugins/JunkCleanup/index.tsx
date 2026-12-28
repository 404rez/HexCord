/*
 * Vencord, a Discord client mod
 * Copyright (c) 2026 Vendicated and contributors
 * SPDX-License-Identifier: GPL-3.0-or-later
 */
// HexCord adaptation of TestCord JunkCleanup.
import definePlugin, { OptionType } from "@utils/types";
import { definePluginSettings } from "@api/Settings";
const hide = (description: string, value = true) => ({ type: OptionType.BOOLEAN as const, description, default: value, restartNeeded: true });
const settings = definePluginSettings({
    merch: hide("Hide merchandise link in settings"),
    social: hide("Hide social media links in settings"),
    apps: hide("Hide Download Apps button"),
    console: hide("Hide transfer to console button", false),
    header: hide("Hide activity names above expanded activities", false)
});

export default definePlugin({
    name: "JunkCleanup",
    description: "Trim optional social links, merchandise, app download prompts, console transfers and activity headings.",
    authors: [{ name: "Sqaaakoi", id: 0n }, { name: "HexCord", id: 0n }],
    tags: ["Appearance"],
    settings,
    patches: [
        {
            find: ".USER_SETTINGS_MERCH_LINK_CONFIRMED)",
            replacement: [
                { predicate: () => settings.store.merch, match: /\[\i\.\i\.MERCHANDISE\]:\{/, replace: "$&predicate:()=>false," },
                { predicate: () => settings.store.social, match: /\[\i\.\i\.SOCIAL_LINKS\]:\{/, replace: "$&predicate:()=>false," }
            ]
        },
        {
            find: "app-download-button",
            predicate: () => settings.store.apps,
            replacement: { match: /(?<=return)(?=\(0,\i\.jsx\)\(\i,\{.{0,100}?id:"app-download-button")/, replace: " null;" }
        },
        {
            find: '"transfer-".concat',
            predicate: () => settings.store.console,
            replacement: { match: /(?<=function \i\(\i\){)(?=let.{0,500}?"Console Transfer Item")/, replace: "return null;" }
        },
        {
            find: ".activityPanelContainer,",
            predicate: () => settings.store.header,
            replacement: { match: /\i\?null:\(0,\i\.jsx\)\("div",{className:\i\.header,.{0,150}\i\.name}\)}\),/, replace: "" }
        }
    ]
});
