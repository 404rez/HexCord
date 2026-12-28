/*
 * Vencord, a Discord client mod
 * Copyright (c) 2026 Vendicated and contributors
 * SPDX-License-Identifier: GPL-3.0-or-later
 */
// HexCord adaptation of TestCord OldTitleBar.
import definePlugin, { OptionType } from "@utils/types";
import { definePluginSettings } from "@api/Settings";
const settings = definePluginSettings({
    history: { type: OptionType.BOOLEAN, description: "Back and forward buttons", default: true, onChange: reset },
    reload: { type: OptionType.BOOLEAN, description: "Reload button", default: true, onChange: reset },
    window: { type: OptionType.BOOLEAN, description: "Mirror available window controls", default: true, onChange: reset }
});
let row: HTMLElement | undefined, timer: ReturnType<typeof setInterval> | undefined;
function reset() { row?.remove(); row = undefined; if (timer) attach(); }
function attach() {
    const target = document.querySelector<HTMLElement>('[class*="chat_"] [class*="toolbar_"],section[class*="title_"] [class*="toolbar_"]');
    if (!target || target === row?.parentElement) return;
    row?.remove();
    row = document.createElement("div");
    row.style.cssText = "display:flex;align-items:center;-webkit-app-region:no-drag;gap:4px";
    function add(label: string, symbol: string, click: () => void) {
        const b = document.createElement("button");
        b.title = label;
        b.setAttribute("aria-label", label);
        b.textContent = symbol;
        b.onclick = click;
        b.style.cssText = "color:var(--interactive-normal);width:24px;height:24px;font:18px system-ui";
        row?.append(b);
    }
    if (settings.store.history) {
        add("Go back", "←", () => history.back());
        add("Go forward", "→", () => history.forward());
    }
    if (settings.store.reload) add("Reload Discord", "↻", () => location.reload());
    if (settings.store.window) {
        for (const [label, symbol] of [["Minimize", "−"], ["Maximize", "□"], ["Restore", "❐"], ["Close", "×"]]) {
            const selector = '[class*="winButtons_"] [aria-label="' + label + '" i]';
            if (document.querySelector(selector)) add(label, symbol, () => document.querySelector<HTMLElement>(selector)?.click());
        }
    }
    target.prepend(row);
}

export default definePlugin({
    name: "OldTitleBar",
    description: "Bring back history navigation, reload and available desktop window buttons in the chat header.",
    authors: [{ name: "DevilBro", id: 0n }, { name: "HexCord", id: 0n }],
    tags: ["Appearance"],
    settings,
    start() { timer ??= setInterval(attach, 1500); attach(); },
    stop() { clearInterval(timer); timer = undefined; reset(); }
});
