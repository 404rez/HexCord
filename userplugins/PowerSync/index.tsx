/*
 * Vencord, a Discord client mod
 * Copyright (c) 2026 Vendicated and contributors
 * SPDX-License-Identifier: GPL-3.0-or-later
 */
// HexCord adaptation of TestCord src/testcordplugins/PowerSync/index.tsx
import definePlugin, { OptionType, PluginNative } from "@utils/types";
import { definePluginSettings } from "@api/Settings";
import { findByPropsLazy } from "@webpack";
import { showToast } from "@webpack/common";
const api = () => VencordNative.pluginHelpers?.PowerSync as PluginNative<typeof import("./native")> | undefined;
const games = findByPropsLazy("getRunningGames");
const settings = definePluginSettings({
    plan: { type: OptionType.SELECT, description: "Gaming power plan", options: [
        { label: "High performance", value: "high", default: true },
        { label: "Balanced", value: "balanced" },
        { label: "Power saver", value: "saving" }
    ] },
    ignore: { type: OptionType.STRING, default: "spotify.exe,chrome.exe", description: "Ignored executable names, comma separated" }
});
let enabled = false;
let startup: ReturnType<typeof setTimeout>;
function update(list: { exeName?: string; name?: string }[]) {
    const ignore = settings.store.ignore.split(",").map(s => s.trim().toLowerCase()).filter(Boolean);
    const running = list.some(g => !ignore.includes((g.exeName || g.name || "").toLowerCase()));
    const client = api();
    if (!client) return showToast({ text: "PowerSync requires Windows desktop" });
    void client.sync(enabled && running ? settings.store.plan : "restore")
        .catch(() => showToast({ text: "PowerSync failed. Check your Windows power plan." }));
}

export default definePlugin({
    name: "PowerSync",
    description: "Use an installed Windows power plan during detected games and restore the previous plan on exit.",
    authors: [{ name: "unclide", id: 0n }, { name: "HexCord", id: 0n }],
    tags: ["Utility"],
    settings,
    start() {
        enabled = true;
        if (!IS_WEB) startup = setTimeout(() => update(games.getRunningGames?.() ?? []), 250);
    },
    flux: { RUNNING_GAMES_CHANGE({ games }) { if (Array.isArray(games)) update(games); }, LOGOUT() { clearTimeout(startup); update([]); } },
    stop() { enabled = false; clearTimeout(startup); if (!IS_WEB) update([]); }
});
