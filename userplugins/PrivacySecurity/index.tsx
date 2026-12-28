// HexCord adaptation of Kittycord · src/kittycordplugins/privacySecurity/index.tsx
/*
 * Kittycord, a Discord client mod
 * Copyright (c) 2025 Vendicated and contributors
 * SPDX-License-Identifier: GPL-3.0-or-later
 */
import { isPluginEnabled } from "@api/PluginManager";
import definePlugin from "@utils/types";
import { Button } from "@components/Button";
import Plugins from "~plugins";
import { Settings } from "@api/Settings";
import { TextInput, useState } from "@webpack/common";
function Panel() {
    const [query, search] = useState("");
    const [storage, report] = useState("");
    return <><Button onClick={async ()=>{
        try {
            const estimate = await navigator.storage.estimate();
            report("All client storage on this origin · " + Math.ceil((estimate.usage ?? 0)/1048576) + " MiB");
        } catch { report("Storage usage unavailable"); }
    }}>Check local storage</Button>
        <p>{storage}</p>
        <p>Plugin preferences may be included in settings sync. Local data stores can persist after disabling features. Check each integration before enabling an external service.</p>
        <p>Enabled plugins share the renderer. These declarations describe hooks, not every possible action.</p>
        <TextInput value={query} onChange={search} placeholder="Filter by plugin or hook" aria-label="Filter hooks"/>
        <div style={{ maxHeight:350, overflow:"auto" }}>{Object.entries(Plugins).map(([name,p]) => {
            if (!Settings.plugins[name]?.enabled) return null;
            const hooks = [p.onBeforeMessageSend && "outgoing text", p.onBeforeMessageEdit && "edits",
                p.flux?.MESSAGE_CREATE && "new messages", p.contextMenus && "context menus", p.patches && "code patches",
                p.settings && "settings", typeof VencordNative !== 'undefined' && Object.hasOwn(VencordNative.pluginHelpers ?? {}, name) && "native helper"].filter(Boolean);
            const summary = name + " · " + hooks.join(", ");
            return hooks.length && summary.toLowerCase().includes(query.toLowerCase()) ? <p key={name}>{summary}</p> : null;
        })}</div></>;
}

export default definePlugin({
    name: "PrivacySecurity",
    description: "Inspect enabled plugin access to chat events, outgoing text, native helpers and local settings.",
    authors: [{ name: "Kittycord", id: 0n }, { name: "HexCord", id: 0n }],
    tags: ["Privacy"],
    settingsAboutComponent:()=>isPluginEnabled("PrivacySecurity") ? <Panel/> : <p>Enable the plugin to use these controls.</p>,
});
