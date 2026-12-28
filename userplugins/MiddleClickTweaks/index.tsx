/*
 * Equicord adaptation for HexCord
 * Copyright (c) 2025 Vendicated and contributors
 * SPDX-License-Identifier: GPL-3.0-or-later
 */
import { definePluginSettings } from "@api/Settings";
import definePlugin, { OptionType } from "@utils/types";

const settings = definePluginSettings({
    links: { type: OptionType.BOOLEAN, description: "Block opening links with the middle button", default: false },
    media: { type: OptionType.BOOLEAN, description: "Block opening linked images and videos", default: false },
    allowFocused: { type: OptionType.BOOLEAN, description: "Allow pasting into focused inputs", default: false },
    delay: { type: OptionType.NUMBER, description: "Block paste for this many milliseconds after a middle click", default: 100, min: 0, max: 500 }
});
let time = -Infinity;
function mark(e: MouseEvent) {
    if (e.button === 1) time = performance.now();
}
function block(e: Event) {
    e.preventDefault();
    e.stopPropagation();
}
function paste(e: ClipboardEvent) {
    if (performance.now() - time >= settings.store.delay) return;
    if (settings.store.allowFocused && document.activeElement?.closest('input, textarea, [contenteditable="true"]')) return;
    block(e);
}
function click(e: MouseEvent) {
    if (e.button !== 1 || !(e.target instanceof Element)) return;
    const link = e.target.closest("a[href]");
    if (!link || link.getAttribute("href") === "#") return;
    const media = link.matches('[data-role="img"], [data-role="video"]') || link.querySelector("img, video");
    if (media ? settings.store.media : settings.store.links) block(e);
}

export default definePlugin({
    name: "MiddleClickTweaks",
    description: "Prevent middle-click pasting or opening links and media with separate controls.",
    authors: [{ name: "Etorix", id: 0n }, { name: "korzi", id: 0n }],
    tags: ["Utility", "Shortcuts"],
    settings,
    start() {
        document.addEventListener("mousedown", mark, true);
        document.addEventListener("mouseup", mark, true);
        document.addEventListener("paste", paste, true);
        document.addEventListener("auxclick", click, true);
    },
    stop() {
        time = -Infinity;
        document.removeEventListener("mousedown", mark, true);
        document.removeEventListener("mouseup", mark, true);
        document.removeEventListener("paste", paste, true);
        document.removeEventListener("auxclick", click, true);
    }
});
