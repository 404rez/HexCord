/*
 * Equicord adaptation for HexCord
 * Copyright (c) 2025 Vendicated and contributors
 * SPDX-License-Identifier: GPL-3.0-or-later
 */
import { Settings } from "@api/Settings";
import { showToast } from "@webpack/common";
import definePlugin from "@utils/types";

let original: string[] | undefined;
let applied: string | undefined;
let generation = 0;
function ownsSelection() {
    return !!applied && Settings.enabledThemes.length === 1 && Settings.enabledThemes[0] === applied;
}
function restore() {
    generation++;
    if (original && ownsSelection()) Settings.enabledThemes = original;
    original = undefined;
    applied = undefined;
}
async function key(e: KeyboardEvent) {
    if (e.defaultPrevented || e.repeat || !e.shiftKey || !e.ctrlKey || e.altKey || e.metaKey
        || !["ArrowLeft", "ArrowRight"].includes(e.key)
        || document.activeElement?.closest('input,textarea,[contenteditable="true"]')) return;
    e.preventDefault();
    const token = ++generation;
    try {
        const themes = (await VencordNative.themes.getThemesList()).map(t => t.fileName)
            .filter(name => name.endsWith(".css") && name !== "source.theme.css").sort();
        if (token !== generation) return;
        if (!themes.length) return showToast({ text: "No local themes installed." });
        if (!ownsSelection()) original = [...Settings.enabledThemes];
        const index = themes.indexOf(Settings.enabledThemes[0]);
        const next = index < 0 ? (e.key === "ArrowRight" ? 0 : themes.length - 1)
            : (index + (e.key === "ArrowRight" ? 1 : -1) + themes.length) % themes.length;
        applied = themes[next];
        Settings.enabledThemes = [applied];
        showToast({ text: "Local theme · " + applied });
    } catch {
        if (token === generation) showToast({ text: "Could not read local themes.", variant: "critical" });
    }
}

export default definePlugin({
    name: "QuickThemeSwitcher",
    description: "Cycle installed local CSS themes with Ctrl+Shift+Left or Right. Restore your original selection on disable.",
    authors: [{ name: "prism", id: 0n }],
    tags: ["Utility", "Shortcuts"],
    toolboxActions: { "Restore local themes": restore },
    start() { window.addEventListener("keydown", key); },
    stop() { window.removeEventListener("keydown", key); restore(); }
});
