// HexCord port of Kittycord / src/kittycordplugins/looks/index.tsx
/*
 * Kittycord, a Discord client mod
 * Copyright (c) 2025 Vendicated and contributors
 * SPDX-License-Identifier: GPL-3.0-or-later
 */
import definePlugin, { OptionType } from "@utils/types";
import { definePluginSettings } from "@api/Settings";
import { Button } from "@components/Button";
import { isPluginEnabled } from "@api/PluginManager";
import { Settings } from "@api/Settings";
import { Modal, TextInput, UserStore, closeModal, openModal, showToast, useState, useStateFromStores } from "@webpack/common";

const key = "hc-looks";
interface Look { label: string; color: string; accent: string; font: string; effect: string; emoji: string; title: string; }
const settings = definePluginSettings({ looks: { type: OptionType.CUSTOM, default: {} as Record<string, Look[]> } });
export function capture(label: string): Look {
    const { color, accent, font, effect } = Settings.plugins.NameStyleChanger;
    const { emoji, title } = Settings.plugins.CustomBadges;
    return { label: label.trim().slice(0,40), color, accent, font, effect, emoji, title };
}
export function valid(row: Look) {
    return !!row.label && [row.color, row.accent].every(c => /^#[0-9a-f]{6}$/i.test(c)) &&
        ["inherit","serif","monospace","cursive","system-ui"].includes(row.font) &&
        ["Plain","Glow","Gradient","Underline"].includes(row.effect) &&
        typeof row.emoji === "string" && typeof row.title === "string";
}
function ready() {
    return isPluginEnabled("Looks") && isPluginEnabled("CustomBadges") && isPluginEnabled("NameStyleChanger");
}
export function apply(owner: string, look: Look) {
    if (!ready() || !owner || owner !== UserStore.getCurrentUser()?.id || !valid(look)) return false;
    const { color, accent, font, effect, emoji, title } = look;
    Object.assign(Settings.plugins.NameStyleChanger, { color, accent, font, effect });
    Object.assign(Settings.plugins.CustomBadges, { emoji, title });
    return true;
}
function Panel() {
    const user = useStateFromStores([UserStore], () => UserStore.getCurrentUser());
    const { looks } = settings.use(["looks"]);
    const [label, name] = useState("");
    if (!user || !ready()) return <p>Enable Looks, NameStyleChanger and CustomBadges to use local looks.</p>;
    const rows = looks[user.id] ?? [];
    function save(next: Look[]) {
        if (user.id === UserStore.getCurrentUser()?.id)
            settings.store.looks = { ...settings.store.looks, [user.id]: next };
    }
    return <div style={{ display: "grid", gap: 8 }}>
        <TextInput label="Look name" maxLength={40} value={label} onChange={name}/>
        <Button disabled={!label.trim()} onClick={() => {
            const row = capture(label);
            if (!valid(row)) return showToast({ text: "Check both colors and the selected name style." });
            save([row, ...rows.filter(r => r.label !== row.label)]);
            name("");
        }}>Save or replace current look</Button>
        <p>Applying a look updates shared local plugin preferences.</p>
        {rows.map(l => <div key={l.label}>
            <p>{l.label} · {l.effect}</p>
            <span style={{ color: l.color, fontFamily: l.font }}>{user.globalName || user.username}</span>
            <span title={l.title}> {l.emoji} </span>
            <Button disabled={!valid(l)} onClick={() => { if (apply(user.id,l)) showToast({ text: "Look applied." }); }}>Apply</Button>
            <Button variant="secondary" onClick={() => save(rows.filter(r => r.label !== l.label))}>Delete</Button>
        </div>)}
    </div>;
}

export default definePlugin({
    name: "Looks",
    description: "Save, preview and restore named combinations of your local name style and custom badge.",
    authors: [{ name: "Kittycord", id: 0n }, { name: "HexCord", id: 0n }],
    tags: ["Appearance"],
    settings, settingsAboutComponent: Panel,
    toolboxActions: { "Choose local look": () => openModal(props =>
        <Modal {...props} title="Local looks"><Panel/></Modal>, { modalKey: key }) },
    stop() { closeModal(key); }
});
