/*
 * TestCord adaptation for HexCord
 * Copyright (c) 2026 Vendicated and contributors
 * SPDX-License-Identifier: GPL-3.0-or-later
 */
import { definePluginSettings } from "@api/Settings";
import definePlugin, { OptionType } from "@utils/types";

const settings = definePluginSettings({
    hintKey: { type: OptionType.STRING, default: "f", description: "Key to display hints" },
    alphabet: { type: OptionType.STRING, default: "asdfghjkl", description: "Letters for keyboard hints" },
    distance: { type: OptionType.NUMBER, default: 300, min: 20, max: 1500, description: "Pixels per J or K press" },
    focus: { type: OptionType.BOOLEAN, default: true, description: "Focus the target instead of clicking it immediately" }
});

const targets = new Map<string, { el: HTMLElement; badge: HTMLElement; }>();
let prefix = "";
export function labels(count: number, input: string) {
    const letters = [...new Set(input.toLowerCase().replace(/[^a-z]/g, ""))];
    if (letters.length < 2) return labels(count, "asdfghjkl");
    const width = Math.max(1, Math.ceil(Math.log(Math.max(1, count)) / Math.log(letters.length)));
    return Array.from({ length: count }, (_, n) => Array.from({ length: width }, (_, i) =>
        letters[Math.floor(n / letters.length ** i) % letters.length]).join(""));
}
function reset() {
    targets.forEach(({ badge }) => badge.remove());
    targets.clear();
    prefix = "";
}
function hint() {
    const source = document.querySelector('[role="dialog"]') ?? document;
    const visible = [...source.querySelectorAll<HTMLElement>('a[href], button, [role="link"], [role="button"]')]
        .filter(el => {
            if (el.closest('[disabled], [aria-disabled="true"], [aria-hidden="true"]')) return false;
            const r = el.getBoundingClientRect();
            const top = document.elementFromPoint(r.left + r.width / 2, r.top + r.height / 2);
            return r.width > 0 && r.height > 0 && !!top && el.contains(top);
        }).slice(0, 300);
    const keys = labels(visible.length, settings.store.alphabet);
    visible.forEach((el, i) => {
        const badge = document.createElement("span");
        const r = el.getBoundingClientRect();
        badge.setAttribute("aria-hidden", "true");
        badge.style.cssText = "position:fixed;pointer-events:none;z-index:2147483647;padding:2px 4px;border:1px solid #222;border-radius:4px;background:#fff9e8;color:#161616;font:600 13px monospace";
        badge.style.left = Math.max(0, r.left) + "px";
        badge.style.top = Math.max(0, r.top) + "px";
        badge.textContent = keys[i];
        document.body.append(badge);
        targets.set(keys[i], { el, badge });
    });
}
function key(e: KeyboardEvent) {
    if (e.isComposing || e.defaultPrevented || e.ctrlKey || e.altKey || e.metaKey || e.shiftKey
        || document.activeElement?.closest('input, textarea, [role="textbox"], [contenteditable="true"]')) return reset();
    const k = e.key.toLowerCase();
    if (e.repeat && targets.size) { e.preventDefault(); return; }
    if (targets.size) {
        prefix += k;
        const match = targets.get(prefix)?.el;
        if (match || ![...targets.keys()].some(code => code.startsWith(prefix))) reset();
        else targets.forEach(({ badge }, code) => { badge.hidden = !code.startsWith(prefix); });
        if (match?.isConnected) {
            if (settings.store.focus) match.focus();
            else match.click();
        }
    } else if (k === settings.store.hintKey.toLowerCase() && !e.repeat) hint();
    else if (k === "j" || k === "k") {
        const scroller = document.querySelector('[class*="chatContent"] [class*="scroller_"]');
        if (!scroller) return;
        scroller.scrollBy(0, (k === "j" ? 1 : -1) * settings.store.distance);
    } else return;
    e.preventDefault();
    e.stopPropagation();
}

export default definePlugin({
    name: "Vimium",
    description: "Press F outside inputs for keyboard hints on links and buttons. J and K scroll chat.",
    authors: [{ name: "SirPhantom89", id: 0n }],
    tags: ["Utility", "Shortcuts"],
    settings,
    start() {
        document.addEventListener("keydown", key, true);
        for (const event of ["blur", "resize", "scroll", "pointerdown"]) window.addEventListener(event, reset, true);
    },
    stop() {
        document.removeEventListener("keydown", key, true);
        for (const event of ["blur", "resize", "scroll", "pointerdown"]) window.removeEventListener(event, reset, true);
        reset();
    }
});
