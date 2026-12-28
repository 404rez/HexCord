/*
 * Kittycord, a Discord client mod
 * Copyright (c) 2025 Vendicated and contributors
 * SPDX-License-Identifier: GPL-3.0-or-later
 */
// HexCord adaptation of Kittycord KittycordStudio.
import definePlugin, { OptionType } from "@utils/types";
import { showToast, useState } from "@webpack/common";
import { definePluginSettings } from "@api/Settings";
import { Button } from "@components/Button";
type Palette = { background: string; accent: string; ink: string; radius: number; sparkle: boolean; };
const graphite: Palette = { background: "#151619", accent: "#bbd0ff", ink: "#eeeeee", radius: 12, sparkle: false };
let style: HTMLStyleElement | undefined;
function validate(input: Palette): Palette | null {
    if (!input || ![input.background, input.accent, input.ink].every(v => typeof v === "string" && /^#[\da-f]{6}$/i.test(v))
        || !Number.isInteger(input.radius) || input.radius < 0 || input.radius > 28 || typeof input.sparkle !== "boolean") return null;
    const { background, accent, ink, radius, sparkle } = input;
    return { background, accent, ink, radius, sparkle };
}
function apply() {
    if (!style) return;
    const { background, accent, ink, radius, sparkle } = validate(settings.store.current) ?? graphite;
    style.textContent = '#app-mount{--background-base-low:' + background + ';--background-base-lower:color-mix(in srgb,' +
        background + ' 90%,black);--text-normal:' + ink + ';--text-link:' + accent + ';--radius-md:' + radius + 'px;--radius-lg:' + radius + 'px;}' +
        (sparkle ? '#app-mount [class*="title_"] h1::after{content:" ✦";color:' + accent + ';pointer-events:none}' : "");
}
function Studio() {
    const { current, gallery } = settings.use(["current", "gallery"]);
    const [json, edit] = useState("");
    function change(next: Palette) { settings.store.current = next; apply(); }
    return <div style={{ display: "grid", gap: 10, color: "var(--text-normal)" }}>
        {(["background", "ink", "accent"] as const).map(field => <label key={field}>
            <input type="color" value={current[field]} onChange={e => change({ ...current, [field]: e.currentTarget.value })}/> {field}
        </label>)}
        <label>Roundness {current.radius}px <input type="range" min={0} max={28} value={current.radius}
            onChange={e => change({ ...current, radius: Number(e.currentTarget.value) })}/></label>
        <label><input type="checkbox" checked={current.sparkle} onChange={() => change({ ...current, sparkle: !current.sparkle })}/> Title sparkles</label>
        <div style={{ background: current.background, color: current.ink, padding: 10, borderRadius: current.radius }}>Preview
            <strong style={{ color: current.accent }}> · Link{current.sparkle ? " ✦" : ""}</strong></div>
        <Button onClick={() => { settings.store.gallery = [current, ...gallery].slice(0, 12); }}>Save palette</Button>
        <Button onClick={() => change(graphite)}>Restore graphite</Button>
        {gallery.map((palette, i) => <div key={i} style={{ display: "flex", gap: 10 }}>
            <button style={{ background: palette.background, color: palette.ink, borderRadius: palette.radius }}
                onClick={() => change(palette)}>Palette {i + 1} <span style={{ color: palette.accent }}>✦</span></button>
            <Button variant="secondary" onClick={() => { settings.store.gallery = gallery.filter((_, n) => n !== i); }}>Remove</Button>
        </div>)}
        <textarea aria-label="Palette JSON" rows={4} maxLength={512} value={json} onChange={e => edit(e.currentTarget.value)}/>
        <Button onClick={() => edit(JSON.stringify(current))}>Export to text box</Button>
        <Button onClick={() => {
            try {
                const palette = validate(JSON.parse(json));
                if (palette) return change(palette);
            } catch { /* Report malformed input below. */ }
            showToast({ text: "Invalid palette. Check all three colors, radius and sparkle." });
        }}>Import from text box</Button>
    </div>;
}
const settings = definePluginSettings({
    current: { type: OptionType.CUSTOM, default: graphite },
    gallery: { type: OptionType.CUSTOM, default: [] as Palette[] },
    studio: { type: OptionType.COMPONENT, component: Studio }
});

export default definePlugin({
    name: "KittycordStudio",
    description: "Create and share color palettes as validated JSON. Adjust roundness, add sparkles and save a gallery of presets.",
    authors: [{ name: "Kittycord", id: 0n }, { name: "HexCord", id: 0n }],
    tags: ["Appearance"],
    settings,
    start() { style ??= document.createElement("style"); document.head.append(style); apply(); },
    stop() { style?.remove(); style = undefined; }
});
