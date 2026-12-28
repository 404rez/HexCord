// SPDX-License-Identifier: GPL-3.0-or-later
// Based on OpenCord / TypingSettings by SirPhantom89. Copyright 2024–2026 Vendicated and contributors.
import { definePluginSettings } from "@api/Settings";
import definePlugin, { OptionType } from "@utils/types";

let style: HTMLStyleElement | undefined;
function update() {
    if (!style) return;
    const { caret, scrollbar, fade, speed } = settings.store;
    const valid = (color: string) => /^#[0-9a-f]{6}$/i.test(color) ? color : "auto";
    const field = '[class*="channelTextArea"] [data-slate-editor="true"]';
    style.textContent = field + "{caret-color:" + valid(caret) + " !important;}" +
        '[class*="channelTextArea"] [class*="scrollableContainer"]{scrollbar-color:' +
        (valid(scrollbar) === "auto" ? "auto" : scrollbar + " transparent") + ";}" +
        (fade ? "@media (prefers-reduced-motion:no-preference){@keyframes hc-type{from{opacity:.55}to{opacity:1}}" +
            field + " [data-slate-string]{animation:hc-type " + Math.min(400, Math.max(30, speed || 120)) + "ms ease-out}}" : "");
}
const settings = definePluginSettings({
    caret: { type: OptionType.STRING, description: "Caret hex color.", default: "#e5e5e7", onChange: update },
    scrollbar: { type: OptionType.STRING, description: "Scrollbar hex color.", default: "#909095", onChange: update },
    fade: { type: OptionType.BOOLEAN, description: "Fade in newly created text spans.", default: true, onChange: update },
    speed: { type: OptionType.NUMBER, description: "Fade duration in milliseconds (30–400).", default: 120, onChange: update }
});

export default definePlugin({
    name: "TypingSettings",
    description: "Customize the composer caret, scrollbar and new text animation with reduced motion support.",
    authors: [{ name: "SirPhantom89", id: 0n }],
    tags: ["Chat", "Appearance"],
    settings,
    start() {
        style = document.createElement("style");
        document.head.appendChild(style);
        update();
    },
    stop() {
        style?.remove();
        style = undefined;
    }
});
