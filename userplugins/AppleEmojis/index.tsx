/*
 * Vencord, a Discord client mod
 * Copyright (c) 2026 Vendicated and contributors
 * SPDX-License-Identifier: GPL-3.0-or-later
 */
// HexCord adaptation of evencord AppleEmojis.
import definePlugin, { OptionType } from "@utils/types";
import { showToast } from "@webpack/common";
import { definePluginSettings } from "@api/Settings";
const settings = definePluginSettings({
    fallback: { type: OptionType.BOOLEAN, default: true, description: "Use system emoji when Apple Color Emoji is missing", onChange: refresh }
});
const selector = 'img.emoji[alt]:not([data-id])';
let observer: MutationObserver | undefined;
let canvas: HTMLCanvasElement | undefined;
const cache = new Map<string, { image:string; created:number }>();
const changed = new Map<HTMLImageElement, { before: string; ours: string; }>();
function replace(image: HTMLImageElement) {
    const glyph = image.alt;
    if (!glyph || glyph.length > 32 || !/[\p{Extended_Pictographic}\p{Regional_Indicator}\u20e3]/u.test(glyph) || glyph.includes(":")) return;
    if (!cache.has(glyph)) {
        const ctx = canvas?.getContext("2d");
        if (!ctx) return;
        ctx.clearRect(0, 0, 72, 72);
        ctx.font = '58px "Apple Color Emoji","Segoe UI Emoji","Noto Color Emoji",emoji';
        ctx.textAlign = "center";
        ctx.textBaseline = "middle";
        ctx.fillText(glyph, 36, 37, 70);
        if (cache.size >= 300) cache.delete(cache.keys().next().value!);
        cache.set(glyph, { created:Date.now(), image:'url("' + canvas!.toDataURL() + '")' });
    }
    const before = changed.get(image)?.before ?? image.style.content;
    image.style.content = cache.get(glyph)!.image;
    changed.set(image, { before, ours: image.style.content });
}
function revert(img: HTMLImageElement) {
    const entry = changed.get(img);
    if (entry && img.style.content === entry.ours) img.style.content = entry.before;
    changed.delete(img);
}
function visit(node: Node, action: (img: HTMLImageElement) => void) {
    if (!(node instanceof Element)) return;
    if (node instanceof HTMLImageElement && node.matches(selector)) action(node);
    node.querySelectorAll<HTMLImageElement>(selector).forEach(action);
}
function refresh() {
    observer?.disconnect();
    for (const img of changed.keys()) revert(img);
    if (!canvas) return;
    if (!settings.store.fallback && !navigator.platform.includes("Mac")) return showToast({ text: "Enable system fallback outside macOS" });
    visit(document.body, replace);
    observer = new MutationObserver(changes => {
        for (const c of changes) {
            if (c.type === "attributes" && c.target instanceof HTMLImageElement) {
                revert(c.target);
                if (c.target.isConnected && c.target.matches(selector)) replace(c.target);
            }
            c.removedNodes.forEach(n => visit(n, revert));
            c.addedNodes.forEach(n => { if (n.isConnected) visit(n, replace); });
        }
    });
    observer.observe(document.body, { childList: true, subtree: true, attributes: true, attributeFilter: ["alt", "data-id"] });
}

export default definePlugin({
    name: "AppleEmojis",
    cacheSize:()=>cache.size,
    pruneCache(cutoff:number){
        let count=0;
        for(const [key,value] of cache) if(value.created<cutoff){cache.delete(key);count++;}
        return count;
    },
    description: "Render Unicode emoji in chat using an installed Apple Color Emoji font. Optionally use the local system emoji font as a fallback.",
    authors: [{ name: "EvenCord", id: 0n }, { name: "HexCord", id: 0n }],
    tags: ["Appearance"],
    settings,
    start() { canvas = document.createElement("canvas"); canvas.width = canvas.height = 72; refresh(); },
    stop() { canvas = undefined; refresh(); observer = undefined; cache.clear(); }
});
