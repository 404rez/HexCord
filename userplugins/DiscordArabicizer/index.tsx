// SPDX-License-Identifier: GPL-3.0-or-later
// Based on Esharq / DiscordArabicizer by LOSTSTR. Copyright 2024–2026 Vendicated and contributors.
import { Button } from "@components/Button";
import definePlugin from "@utils/types";
import { saveFile } from "@utils/web";
import { cache } from "@webpack";
import { showToast } from "@webpack/common";
import { arabicKeys } from "./keys";

const keyPattern = /^[A-Za-z0-9+/]{6}$/;
function isMessage(value: unknown) {
    return typeof value === "string" ||
        Array.isArray(value) && value.length > 0 && value.every(part =>
            typeof part === "string" || (Array.isArray(part) && part[0] === 1 && typeof part[1] === "string"));
}
export function coverage() {
    const indexed = new Set(arabicKeys.match(/.{6}/g));
    const seen = new Set<string>();
    const missing: string[] = [];
    let tables = 0;
    for (const id of Object.keys(cache ?? {})) {
        try {
            const root = cache[id]?.exports;
            if (!root || typeof root !== "object") continue;
            for (const candidate of [root, Object.getOwnPropertyDescriptor(root, "default")?.value]) {
                if (!candidate || typeof candidate !== "object" || Array.isArray(candidate)) continue;
                const keys = Object.keys(candidate);
                if (keys.length < 5) continue;
                const hashed = keys.filter(k => keyPattern.test(k));
                if (hashed.length < keys.length * 0.8) continue;
                tables++;
                for (const key of hashed) {
                    if (seen.has(key) || !isMessage(Object.getOwnPropertyDescriptor(candidate, key)?.value)) continue;
                    seen.add(key);
                    if (!indexed.has(key)) missing.push(key);
                }
            }
        } catch { /* Skip inaccessible module exports without invoking getters. */ }
    }
    return { tables, keys: seen.size, covered: seen.size - missing.length, missing };
}
function report() {
    const data = coverage();
    if (!data.keys) return showToast({ text: "No compatible loaded locale tables found." });
    showToast({ text: data.covered + " of " + data.keys + " loaded keys covered by Esharq." });
    saveFile(new File([JSON.stringify(data, null, 2)], "arabic-coverage.json", { type: "application/json" }));
}

export default definePlugin({
    name: "DiscordArabicizer",
    description: "Measure Arabic translation coverage of loaded Discord locale keys against the archived Esharq index.",
    authors: [{ name: "LOSTSTR", id: 0n }],
    tags: ["Utility", "Accessibility"],
    toolboxActions: { "Save Arabic coverage report": report },
    settingsAboutComponent: () => <Button onClick={report}>Save Arabic coverage report</Button>
});
