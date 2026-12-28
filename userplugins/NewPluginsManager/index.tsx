// HexCord adaptation of evencord · src/equicordplugins/newPluginsManager/index.tsx
/*
 * Vencord, a Discord client mod
 * Copyright (c) 2024 Vendicated and contributors
 * SPDX-License-Identifier: GPL-3.0-or-later
 */
import definePlugin, { OptionType } from "@utils/types";
import { definePluginSettings } from "@api/Settings";
import { Button } from "@components/Button";
import { plugins } from "@api/PluginManager";
import { showToast } from "@webpack/common";
const settings = definePluginSettings({
    known: { type: OptionType.CUSTOM, default: null as string[] | null }
});
function snapshot() {
    return Object.values(plugins).filter(p => !p.hidden && !p.required && !p.name.endsWith("API"))
        .flatMap(p => [p.name, ...Object.keys(p.settings?.def ?? {}).map(key => p.name + " · " + key)]).sort();
}
function additions(known: string[]) {
    const seen = new Set(known);
    return snapshot().filter(k => !seen.has(k) && (!k.includes(" · ") || seen.has(k.split(" · ")[0])));
}
function Panel() {
    const { known } = settings.use(["known"]);
    const rows = additions(known ?? []);
    return <div>
        <p>{known ? rows.length + " new plugins or settings" : "Save the current library before your next update."}</p>
        <Button onClick={() => settings.store.known = snapshot()}>Mark current library as seen</Button>
        {rows.map(k => <p key={k}>{k}</p>)}
    </div>;
}

export default definePlugin({
    name: "NewPluginsManager",
    description: "See newly installed plugins and settings since the last acknowledged snapshot.",
    authors: [{ name: "Sqaaakoi", id: 0n }, { name: "HexCord", id: 0n }],
    tags: ["Utility"],
    settings,
    settingsAboutComponent: Panel,
    start() {
        if (!settings.store.known) settings.store.known = snapshot();
        const count = additions(settings.store.known).length;
        if (count) showToast({ text: count + " changes in NewPluginsManager" });
    }
});
