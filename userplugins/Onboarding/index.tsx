// HexCord port of Kittycord / src/kittycordplugins/onboarding/index.tsx
/*
 * Kittycord, a Discord client mod
 * Copyright (c) 2025 Vendicated and contributors
 * SPDX-License-Identifier: GPL-3.0-or-later
 */
import definePlugin from "@utils/types";
import { Button } from "@components/Button";
import { Settings } from "@api/Settings";
import { isPluginEnabled, plugins, pluginRequiresRestart, startDependenciesRecursive, startPlugin } from "@api/PluginManager";
import { useState } from "@webpack/common";

export const packs = {
    Reading: ["BetterBios", "MarkdownTables", "BlockKeywords"],
    Productivity: ["CommandPalette", "Bookmarks", "DraftList"],
    Navigation: ["ChannelTabs", "HotkeyNav", "RecentDMSwitcher"],
    Voice: ["VoiceServerInfo", "VoiceStats", "VoiceChannelSearch"]
};
export function enable(name: string) {
    if (!Object.values(packs).flat().includes(name) || !isPluginEnabled("Onboarding")) return "Unavailable";
    const p = plugins[name];
    if (!p || p.required || p.hidden) return "Unavailable";
    if (isPluginEnabled(name)) return "Enabled";
    const { restartNeeded, failures } = startDependenciesRecursive(p);
    if (failures.length) return "Dependency error";
    if (restartNeeded || pluginRequiresRestart(p)) {
        Settings.plugins[name].enabled = true;
        return "Restart required";
    }
    if (!startPlugin(p)) return "Start failed";
    Settings.plugins[name].enabled = true;
    return "Enabled";
}
function Panel() {
    const [selected, set] = useState<string[]>([]);
    const [results, update] = useState<string[]>([]);
    return <div>
        <p>Choose optional plugins and their required dependencies. Already enabled plugins stay enabled.</p>
        {Object.entries(packs).map(([title, names]) => <div key={title} style={{ marginBlock: 12 }}>
            <Button variant="secondary" onClick={() => set([...new Set([...selected, ...names])])}>Select {title}</Button>
            {names.map(name => <label key={name} style={{ display: "block", marginBlock: 6 }}>
                <input type="checkbox" disabled={!plugins[name] || isPluginEnabled(name)}
                    checked={!!plugins[name] && (isPluginEnabled(name) || selected.includes(name))}
                    onChange={event => set(event.target.checked ? [...selected, name] : selected.filter(n => n !== name))}/>
                <b>{name}</b> · {plugins[name]?.description}
            </label>)}
        </div>)}
        <Button disabled={!selected.length || !isPluginEnabled("Onboarding")} onClick={() => {
            update(selected.map(name => name + " · " + enable(name))); set([]);
        }}>Enable selected plugins</Button>
        {results.map(line => <p role="status" key={line}>{line}</p>)}
    </div>;
}

export default definePlugin({
    name: "Onboarding",
    description: "Choose a starter pack and review each plugin before enabling selected features.",
    authors: [{ name: "Kittycord", id: 0n }, { name: "HexCord", id: 0n }],
    tags: ["Utility"],
    settingsAboutComponent: Panel
});
