/*
 * Equicord adaptation for HexCord
 * Copyright (c) 2026 Vendicated and contributors
 * SPDX-License-Identifier: GPL-3.0-or-later
 */
import { isPluginEnabled, plugins } from "@api/PluginManager";
import { openPluginModal } from "@components/settings";
import { SettingsRouter } from "@webpack/common";
import { Entry, searchDialog } from "./search";
import definePlugin from "@utils/types";

const recent: string[] = [];
export function actions(query: string) {
    const rows: Entry[] = ["plugins", "themes", "main", "backup_restore"].map(key => ({
        label: "HexCord · " + key.replace("_", " "),
        run: () => SettingsRouter.openUserSettings("vencord_" + key + "_panel")
    }));
    for (const plugin of Object.values(plugins)) {
        if (plugin.hidden || plugin.name === "CommandPalette") continue;
        rows.push({ label: plugin.name + " · Settings and info", run: () => openPluginModal(plugin) });
        if (isPluginEnabled(plugin.name) && plugin.toolboxActions && typeof plugin.toolboxActions === "object")
            for (const [label, run] of Object.entries(plugin.toolboxActions))
                rows.push({ label: plugin.name + " · " + label, run });
    }
    const rank = (label: string) => recent.includes(label) ? recent.indexOf(label) : 20;
    return rows.filter(item => query.toLowerCase().split(/\s+/).every(word => item.label.toLowerCase().includes(word)))
        .sort((a, b) => rank(a.label) - rank(b.label)).slice(0, 35)
        .map(item => ({ label: item.label, run() {
            if (recent.includes(item.label)) recent.splice(recent.indexOf(item.label), 1);
            recent.unshift(item.label);
            recent.splice(15);
            return item.run();
        } }));
}
const dialog = searchDialog("Command palette", "P", "Search actions and plugin settings. Enter runs the first match.", actions);

export default definePlugin({
    name: "CommandPalette",
    description: "Alt+Shift+P searches plugin settings and active toolbox actions. Recently used actions appear first.",
    authors: [{ name: "justjxke", id: 0n }],
    tags: ["Utility", "Shortcuts"],
    ...dialog,
    stop() { dialog.stop(); recent.length = 0; }
});
