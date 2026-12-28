/*
 * Kittycord, a Discord client mod
 * Copyright (c) 2025 Vendicated and contributors
 * SPDX-License-Identifier: GPL-3.0-or-later
 */
// HexCord adaptation of Kittycord Modes.
import definePlugin, { OptionType } from "@utils/types";
import { showToast, TextInput, useState, openModal, closeModal, Modal } from "@webpack/common";
import { definePluginSettings } from "@api/Settings";
import { Button } from "@components/Button";
import { isPluginEnabled } from "@api/PluginManager";
import { Settings } from "@api/Settings";
import { plugins, startPlugin, stopPlugin, pluginRequiresRestart } from "@api/PluginManager";
import type { RenderModalProps } from "@vencord/discord-types";

const key = "hc-modes";
const choices = ["Lightcord", "PanelLayout", "KittyMotion", "NoButtons", "CursorBuddy", "Declutter", "FocusMode", "GameMode", "CompactCompose", "DisableAnimations"];
type Mode = { name: string; themes: string[]; active: string[]; };
const settings = definePluginSettings({
    saved: { type: OptionType.CUSTOM, default: [] as Mode[] }
});
function apply(mode: Mode) {
    const errors: string[] = [];
    for (const id of choices) {
        const p = plugins[id];
        if (!p || p.required || p.isDependency || pluginRequiresRestart(p) || p.dependencies?.length) continue;
        const enabled = mode.active.includes(id);
        if (isPluginEnabled(id) === enabled) continue;
        if (enabled ? startPlugin(p) : stopPlugin(p)) Settings.plugins[id].enabled = enabled;
        else errors.push(id);
    }
    Settings.enabledThemes = mode.themes.filter(file => /^[^/\\:]+\.css$/i.test(file));
    showToast({ text: errors.length ? "Could not switch " + errors.join(", ") : "Applied " + mode.name });
}
function List(props: RenderModalProps) {
    const [label, set] = useState("");
    const { saved } = settings.use(["saved"]);
    const name = label.trim().slice(0, 40);
    return <Modal {...props} title="Appearance modes" size="md">
        <div style={{ display: "grid", gap: 8, maxHeight: "55vh", overflow: "auto" }}>
            Capture local themes and the current states of {choices.join(", ")}.
            <TextInput value={label} onChange={set} placeholder="New mode name"/>
            <Button disabled={!name || saved.length >= 20 || saved.some(m => m.name === name)} onClick={() => {
                settings.store.saved = [...saved, { name, themes: [...Settings.enabledThemes], active: choices.filter(id => isPluginEnabled(id)) }];
                set("");
            }}>Capture current appearance</Button>
            {saved.map(m => <div key={m.name}>
                <strong>{m.name}</strong> · {m.themes.length} themes · {m.active.join(", ")}
                <Button onClick={() => apply(m)}>Apply</Button>
                <Button variant="secondary" onClick={() => { settings.store.saved = saved.filter(item => item.name !== m.name); }}>Remove</Button>
            </div>)}
        </div>
    </Modal>;
}
function open() { openModal(props => <List {...props}/>, { modalKey: key }); }

export default definePlugin({
    name: "Modes",
    description: "Save named combinations of installed themes and optional appearance plugins, then recall them from the toolbox.",
    authors: [{ name: "Kittycord", id: 0n }, { name: "HexCord", id: 0n }],
    tags: ["Appearance"],
    settings,
    settingsAboutComponent: () => <Button onClick={open}>Appearance modes</Button>,
    toolboxActions: { "Appearance modes": open },
    stop() { closeModal(key); }
});
