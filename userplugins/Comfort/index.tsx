/*
 * Kittycord adaptation for HexCord
 * Copyright (c) 2026 Vendicated and contributors
 * SPDX-License-Identifier: GPL-3.0-or-later
 */
import { definePluginSettings } from "@api/Settings";
import { Button } from "@components/Button";
import { openPluginModal } from "@components/settings";
import { plugins } from "@api/PluginManager";
import definePlugin, { OptionType } from "@utils/types";

const settings = definePluginSettings({
    reduce: { type: OptionType.BOOLEAN, default: true, description: "Reduce interface animations", onChange: render },
    blur: { type: OptionType.BOOLEAN, default: true, description: "Remove backdrop blur", onChange: render },
    effects: { type: OptionType.BOOLEAN, default: true, description: "Hide profile effects", onChange: render },
    frames: { type: OptionType.BOOLEAN, default: true, description: "Hide avatar decorations", onChange: render },
    plates: { type: OptionType.BOOLEAN, default: true, description: "Hide nameplate backgrounds", onChange: render }
});
let style: HTMLStyleElement | undefined;
export function preset(mode: "calm" | "focus" | "default") {
    const hide = mode !== "default";
    Object.assign(settings.store, { reduce: mode === "calm", blur: mode === "calm", effects: hide, frames: hide, plates: hide });
    render();
}
export function rules() {
    const { reduce, blur, effects, frames, plates } = settings.store;
    return [
        reduce && "#app-mount *,#app-mount *::before,#app-mount *::after{animation-duration:1ms!important;animation-iteration-count:1!important;transition-duration:1ms!important;scroll-behavior:auto!important}",
        blur && "#app-mount *{backdrop-filter:none!important}",
        effects && '[class*="profileEffects_"]{display:none!important}',
        frames && '[class*="avatarDecoration_"]{display:none!important}',
        plates && '[class*="nameplate_"] video,[class*="nameplate_"] img,[class*="nameplateContainer_"] video{visibility:hidden!important}'
    ].filter(Boolean).join("\n");
}
function render() { if (style) style.textContent = rules(); }

export default definePlugin({
    name: "Comfort",
    description: "Switch between calm and focus presets for animations, blur, profile effects, avatar frames and nameplates.",
    authors: [{ name: "Kittycord", id: 0n }],
    tags: ["Utility", "Servers"],
    settings,
    settingsAboutComponent: () => <div style={{ display: "flex", gap: 6, flexWrap: "wrap" }}>
        <Button onClick={() => preset("calm")}>Calm</Button>
        <Button onClick={() => preset("focus")}>Focus</Button>
        <Button onClick={() => preset("default")}>Clear effects</Button>
        {["QuietHours", "Wellbeing", "KittyMotion"].map(name => plugins[name] &&
            <Button key={name} variant="secondary" onClick={() => openPluginModal(plugins[name])}>{name}</Button>)}
    </div>,
    toolboxActions: { "Comfort · Calm": () => preset("calm"), "Comfort · Focus": () => preset("focus"), "Comfort · Clear": () => preset("default") },
    start() { style = document.createElement("style"); document.head.append(style); render(); },
    stop() { style?.remove(); style = undefined; }
});
