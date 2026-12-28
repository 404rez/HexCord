// HexCord adaptation of Illegalcord · src/illegalcordplugins/shareClientConfig/index.tsx
/*
 * Vencord, a Discord client mod
 * Copyright (c) 2026 Vendicated and contributors
 * SPDX-License-Identifier: GPL-3.0-or-later
 */
import definePlugin, { OptionType } from "@utils/types";
import { Button } from "@components/Button";
import { Settings } from "@api/Settings";
import { plugins } from "@api/PluginManager";
import { saveFile } from "@utils/web";
import { showToast, useState } from "@webpack/common";

// Only these cosmetic booleans can cross the file boundary.
const allowed = ["Declutter", "HideChatButtons", "CleanerDiscord", "HideSidebarTabs", "NoButtons", "KittyMotion", "PerformanceBoost", "CursorBuddy"];
function snapshot() {
    const rows: Record<string, boolean> = {};
    for (const name of allowed) {
        for (const [k, def] of Object.entries(plugins[name]?.settings?.def ?? {})) {
            const value = Settings.plugins[name]?.[k];
            if (def.type === OptionType.BOOLEAN && typeof value === "boolean") rows[name + "." + k] = value;
        }
    }
    return rows;
}
function Panel() {
    const [changes, set] = useState<Record<string, boolean>>({});
    function download() {
        saveFile(new File([JSON.stringify({ hexcordAppearance: snapshot() }, null, 2)], "HexCord-appearance.json", { type: "application/json" }));
    }
    async function preview(file?: File) {
        set({});
        if (!file) return;
        try {
            if (file.size > 32768) throw Error();
            const incoming = JSON.parse(await file.text()).hexcordAppearance;
            const current = snapshot();
            const diff = Object.entries(current).filter(([k,v]) => typeof incoming[k] === "boolean" && incoming[k] !== v);
            set(Object.fromEntries(diff.map(([k]) => [k, incoming[k]])));
            showToast({ text: diff.length + " supported changes found." });
        } catch { showToast({ text: "Invalid appearance file.", variant: "critical" }); }
    }
    return <div>
        <Button onClick={download}>Save appearance choices</Button>
        <p>Review a HexCord appearance file. Some changes require restart.</p>
        <input aria-label="Preview appearance choices" type="file" accept=".json" onChange={e => preview(e.target.files?.[0])}/>
        {Object.entries(changes).map(([k,v]) => <p key={k}>{k} → {String(v)}</p>)}
        <Button disabled={!Object.keys(changes).length} onClick={() => {
            for (const [key, value] of Object.entries(changes)) {
                const [name, k] = key.split(".");
                Settings.plugins[name][k] = value;
            }
            set({});
        }}>Apply listed changes</Button>
    </div>;
}

export default definePlugin({
    name: "ShareClientConfig",
    description: "Export a JSON snapshot of cosmetic controls and preview individual changes before importing.",
    authors: [{ name: "irritably", id: 0n }, { name: "HexCord", id: 0n }],
    tags: ["Utility"],
    settingsAboutComponent: Panel
});
