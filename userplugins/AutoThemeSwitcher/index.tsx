/*
 * Vencord, a Discord client mod
 * Copyright (c) 2024 Vendicated and contributors
 * SPDX-License-Identifier: GPL-3.0-or-later
 */
// HexCord adaptation of TestCord AutoThemeSwitcher by maddie480, adorabilis and ichi0995.
import { definePluginSettings } from "@api/Settings";
import definePlugin, { OptionType } from "@utils/types";
import { Settings } from "@api/Settings";
import { addThemeChangeListener, removeThemeChangeListener } from "@api/Themes";

const settings = definePluginSettings({
    light: { type: OptionType.STRING, default: "", description: "Day theme filename, including .theme.css", onChange: refresh },
    dark: { type: OptionType.STRING, default: "", description: "Night theme filename, including .theme.css", onChange: refresh },
    system: { type: OptionType.BOOLEAN, default: true, description: "Follow system appearance instead of local hours", onChange: refresh },
    dayHour: { type: OptionType.SLIDER, default: 7, description: "Day begins at hour (24-hour clock)", markers: [0,3,6,9,12,15,18,21,23], onChange: refresh },
    nightHour: { type: OptionType.SLIDER, default: 19, description: "Night begins at hour (24-hour clock)", markers: [0,3,6,9,12,15,18,21,23], onChange: refresh },
});

const changed = new Map<CSSImportRule, string>();
let query: MediaQueryList | undefined;
let timer: number | undefined;

function restore() {
    for (const [rule, previous] of changed) {
        if (rule.media.mediaText === "not all") rule.media.mediaText = previous;
    }
    changed.clear();
}

function refresh() {
    if (!query) return;
    const { light, dark, system, dayHour, nightHour } = settings.store;
    const hour = new Date().getHours();
    const day = dayHour < nightHour ? hour >= dayHour && hour < nightHour : hour >= dayHour || hour < nightHour;
    const exclude = system ? (query.matches ? light : dark) : (day ? dark : light);
    const themes = Settings.enabledThemes;
    const rules = (document.querySelector<HTMLStyleElement>("#vencord-themes"))?.sheet?.cssRules;
    if (!light || !dark || light === dark || !themes.includes(light) || !themes.includes(dark) || !rules) return restore();
    // Pinned Vencord appends local theme imports after any remote links.
    const imports = Array.from(rules).filter((rule): rule is CSSImportRule => rule instanceof CSSImportRule
        && /^(?:vencord:\/\/\/themes\/|blob:)/.test(rule.href));
    if (imports.length !== themes.length) return restore();
    const rule = imports[themes.indexOf(exclude)];
    if (changed.has(rule)) return;
    restore();
    changed.set(rule, rule.media.mediaText);
    rule.media.mediaText = "not all";
}

export default definePlugin({
    name: "AutoThemeSwitcher",
    description: "Schedule two enabled local CSS themes by time or system appearance. Enter the filenames in settings.",
    authors: [{ name: "maddie480, adorabilis and ichi0995", id: 0n }, { name: "HexCord", id: 0n }],
    tags: ["Appearance","Customisation"],
    settings,
    start() {
        if (query) return;
        query = window.matchMedia("(prefers-color-scheme: dark)");
        query.addEventListener("change", refresh);
        addThemeChangeListener(refresh);
        timer = window.setInterval(refresh, 60000);
        refresh();
    },
    stop() {
        window.clearInterval(timer);
        query?.removeEventListener("change", refresh);
        query = undefined;
        removeThemeChangeListener(refresh);
        restore();
    }
});
