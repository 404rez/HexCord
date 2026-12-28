// HexCord adaptation of Kittycord · src/kittycordplugins/safetyDashboard/index.tsx
/*
 * Kittycord, a Discord client mod
 * Copyright (c) 2025 Vendicated and contributors
 * SPDX-License-Identifier: GPL-3.0-or-later
 */
import { isPluginEnabled } from "@api/PluginManager";
import definePlugin, { OptionType } from "@utils/types";
import { definePluginSettings } from "@api/Settings";
import { Settings } from "@api/Settings";
import { UserStore } from "@webpack/common";
const items = ["Review connected apps", "Remove unfamiliar sessions", "Check server DM permissions", "Store recovery codes offline"];
const settings = definePluginSettings({
    checks: { type: OptionType.CUSTOM, default: {} as Record<string, number[]> }
});
function Panel() {
    const id = UserStore.getCurrentUser()?.id;
    const { checks } = settings.use(["checks"]);
    if (!id) return null;
    const done = checks[id] ?? [];
    return <div><p>Two-factor authentication · {UserStore.getCurrentUser()?.mfaEnabled ? "Enabled" : "Check account settings"}</p>
        {["NoTrack", "PrivacyCurtain", "AntiDMAll", "ScamLinkDetector"].map(k => <p key={k}>{k} · {Settings.plugins[k]?.enabled ? "Enabled" : "Off"}</p>)}
        <p>Personal review · {done.length} of {items.length}</p>
        {items.map((t,i) => <label key={i} style={{ display:"block" }}><input type="checkbox" checked={done.includes(i)} onChange={() => {
            if (id === UserStore.getCurrentUser()?.id) settings.store.checks = { ...checks, [id]: done.includes(i) ? done.filter(n=>n!==i) : [...done,i] };
        }}/> {t}</label>)}</div>;
}

export default definePlugin({
    name: "SafetyDashboard",
    description: "Review account safeguards, privacy tools and your own persistent safety checklist.",
    authors: [{ name: "Kittycord", id: 0n }, { name: "HexCord", id: 0n }],
    tags: ["Privacy"],
    settings, settingsAboutComponent:()=>isPluginEnabled("SafetyDashboard") ? <Panel/> : <p>Enable the plugin to use these controls.</p>,
});
