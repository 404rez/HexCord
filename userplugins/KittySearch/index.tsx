// SPDX-License-Identifier: GPL-3.0-or-later
// Based on Kittycord / KittySearch by Kittycord. Copyright 2024–2026 Vendicated and contributors.
import definePlugin from "@utils/types";
import { plugins } from "@api/PluginManager";
import { openPluginModal } from "@components/settings";
import { searchDialog } from "../CommandPalette/search";

export function optionsFor(text: string) {
    const tokens = text.toLowerCase().split(/\s+/).filter(Boolean);
    const rows: { label: string; detail: string; run: () => void; }[] = [];
    for (const plugin of Object.values(plugins)) {
        if (plugin.hidden || !plugin.settings?.def) continue;
        for (const [name, opt] of Object.entries(plugin.settings?.def)) {
            if (!("description" in opt) || opt.hidden || typeof opt.description !== "string") continue;
            const label = plugin.name + " · " + name.replace(/([a-z])([A-Z])/g, "$1 $2");
            const haystack = (label + " " + opt.description).toLowerCase();
            if (!tokens.every(token => haystack.includes(token))) continue;
            rows.push({ label, detail: opt.description, run: () => openPluginModal(plugin) });
            if (rows.length === 35) return rows;
        }
    }
    return rows;
}

export default definePlugin({
    name: "KittySearch",
    description: "Find individual plugin options by name and help text with Alt+Shift+K.",
    authors: [{ name: "Kittycord", id: 0n }],
    tags: ["Utility", "Shortcuts"],
    ...searchDialog("Search plugin options", "K", "Search descriptions and option names. Select a match to open its plugin.", optionsFor)
});
