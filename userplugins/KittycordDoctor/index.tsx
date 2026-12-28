// HexCord adaptation of Kittycord · src/kittycordplugins/doctor/index.tsx
/*
 * Kittycord, a Discord client mod
 * Copyright (c) 2025 Vendicated and contributors
 * SPDX-License-Identifier: GPL-3.0-or-later
 */
import definePlugin from "@utils/types";
import { Button } from "@components/Button";
import { isPluginEnabled, pluginRequiresRestart, plugins, startPlugin } from "@api/PluginManager";
import { showToast, useState } from "@webpack/common";

function scan() {
    return Object.values(plugins).filter(p => !p.required && isPluginEnabled(p.name)).map(p => ({
        name: p.name, missing: (p.dependencies ?? []).filter(dep => !plugins[dep] || !isPluginEnabled(dep)),
        stopped: !p.started, restart: pluginRequiresRestart(p)
    })).filter(r => r.stopped || r.missing.length);
}
function Panel() {
    const [rows, set] = useState(scan);
    function retry(name: string) {
        const p = plugins[name];
        if (!p || p.started || !isPluginEnabled(name) || pluginRequiresRestart(p)) return;
        try {
            if (!startPlugin(p)) showToast({ text: "Could not start " + name, variant: "critical" });
        } finally { set(scan()); }
    }
    return <div>
        <Button onClick={() => set(scan())}>Check plugin health</Button>
        {!rows.length && <p>No startup or dependency issues detected.</p>}
        {rows.map(r => <div key={r.name}>{r.name} · {r.missing.length ? "Missing " + r.missing.join(", ") :
            r.restart ? "Check after restarting" : <Button onClick={() => retry(r.name)}>Retry start</Button>}</div>)}
    </div>;
}

export default definePlugin({
    name: "KittycordDoctor",
    description: "Check for inactive plugins, missing dependencies and restarts. Retry individual failed starts.",
    authors: [{ name: "Kittycord", id: 0n }, { name: "HexCord", id: 0n }],
    tags: ["Utility"],
    settingsAboutComponent: Panel
});
