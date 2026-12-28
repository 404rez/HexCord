/*
 * Vencord, a Discord client mod
 * Copyright (c) 2024 Vendicated and contributors
 * SPDX-License-Identifier: GPL-3.0-or-later
 */
// HexCord adaptation of TestCord ClassHighlighter.
import definePlugin, { OptionType } from "@utils/types";
import { showToast } from "@webpack/common";
import { definePluginSettings } from "@api/Settings";
import { copyWithToast } from "@utils/discord";

const settings = definePluginSettings({
    font: { type: OptionType.BOOLEAN, default: true, description: "Show font and size" },
    box: { type: OptionType.BOOLEAN, default: true, description: "Show padding, margin and radius" },
    layout: { type: OptionType.BOOLEAN, default: true, description: "Show position, display and stacking order" }
});
let tip: HTMLElement | undefined, border: HTMLElement | undefined;
function inspect(e: MouseEvent) {
    if (!tip || !border || !(e.target instanceof Element)) return;
    const target = e.target, rect = target.getBoundingClientRect();
    const style = getComputedStyle(target);
    const selector = Array.from(target.classList).map(c => "." + CSS.escape(c)).join("");
    if (e.type === "click") {
        e.preventDefault();
        e.stopImmediatePropagation();
        if (selector) copyWithToast(selector);
        else showToast({ text: "No class on this element." });
        end();
        return;
    }
    const lines = [selector || target.tagName, "Click to copy · Esc to exit"];
    if (settings.store.font) lines.push(style.font + " · " + style.color);
    if (settings.store.box) lines.push("Padding " + style.padding + " · margin " + style.margin + " · radius " + style.borderRadius);
    if (settings.store.layout) lines.push([style.position, style.display, "z-index " + style.zIndex, style.gap].join(" · "));
    tip.textContent = lines.join("\n");
    Object.assign(border.style, { left: rect.left + "px", top: rect.top + "px", width: rect.width + "px", height: rect.height + "px" });
    tip.style.left = Math.max(4, Math.min(e.clientX + 14, innerWidth - tip.offsetWidth - 8)) + "px";
    tip.style.top = Math.max(4, Math.min(e.clientY + 18, innerHeight - tip.offsetHeight - 8)) + "px";
}
function end() {
    document.removeEventListener("mousemove", inspect, true);
    document.removeEventListener("click", inspect, true);
    tip?.remove();
    border?.remove();
    tip = border = undefined;
}
function toggle() {
    if (tip) return end();
    tip = document.createElement("div");
    border = document.createElement("div");
    const base = "position:fixed;pointer-events:none;z-index:2147483647;";
    tip.style.cssText = base + "white-space:pre-wrap;overflow-wrap:anywhere;max-width:min(420px,90vw);font:13px/1.5 monospace;padding:10px;border-radius:6px;color:white;background:#18191c";
    border.style.cssText = base + "outline:2px solid #67ccff";
    tip.textContent = "Move to inspect · Esc to exit";
    document.body.append(border, tip);
    document.addEventListener("mousemove", inspect, true);
    document.addEventListener("click", inspect, true);
}
function key(e: KeyboardEvent) {
    if (e.key === "Escape") return end();
    if (e.ctrlKey && e.altKey && e.code === "KeyI" && !e.shiftKey && !e.repeat && !e.defaultPrevented) {
        e.preventDefault();
        toggle();
    }
}

export default definePlugin({
    name: "ClassHighlighter",
    description: "Toggle CSS inspection with Ctrl+Alt+I. Hover for class and computed style details. Click to copy the class selector.",
    authors: [{ name: "x2b", id: 0n }, { name: "HexCord", id: 0n }],
    tags: ["Developers"],
    toolboxActions: { "Toggle CSS inspection": toggle },
    settings,
    start() { window.addEventListener("keydown", key); window.addEventListener("blur", end); },
    stop() { window.removeEventListener("keydown", key); window.removeEventListener("blur", end); end(); }
});
