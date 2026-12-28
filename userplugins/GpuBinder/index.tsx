/*
 * Endcord, a Discord client mod
 * Copyright (c) 2026 Vendicated and contributors
 * SPDX-License-Identifier: GPL-3.0-or-later
 */
// HexCord adaptation of Endcord src/plugins/gpuBinder/index.ts
import definePlugin, { OptionType, PluginNative } from "@utils/types";
import { definePluginSettings } from "@api/Settings";
import { showToast } from "@webpack/common";
const api = () => VencordNative.pluginHelpers?.GpuBinder as PluginNative<typeof import("./native")> | undefined;
let enabled = false;
let startup: ReturnType<typeof setTimeout>;
const settings = definePluginSettings({
    preference: { type: OptionType.SELECT, description: "Windows graphics preference for this Discord installation", options: [
        { label: "Leave unchanged", value: 0, default: true }, { label: "Power saving", value: 1 }, { label: "High performance", value: 2 }
    ], onChange: value => { if (enabled) apply(value); } }
});
function apply(value: number) {
    const client = api();
    if (!client) return showToast({ text: "Requires Windows desktop" });
    void client.setPreference(value).then(changed => {
        if (changed) showToast({ text: "Windows GPU preference updated. Restart Discord to use it." });
    }).catch(() => showToast({ text: "Check Windows graphics settings. Existing custom preferences are preserved." }));
}

export default definePlugin({
    name: "GpuBinder",
    description: "Keep a per-executable Windows graphics preference across Discord updates. Existing custom GPU entries are preserved.",
    authors: [{ name: "rootpoi", id: 0n }, { name: "HexCord", id: 0n }],
    tags: ["Utility"],
    settings,
    start() {
        enabled = true;
        startup = setTimeout(() => { if (settings.store.preference) apply(settings.store.preference); }, 150);
    },
    stop() { enabled = false; clearTimeout(startup); if (settings.store.preference) apply(0); }
});
