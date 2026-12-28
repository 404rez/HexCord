/*
 * Kittycord, a Discord client mod
 * Copyright (c) 2024 Vendicated and contributors
 * SPDX-License-Identifier: GPL-3.0-or-later
 */
// HexCord adaptation of Kittycord SmoothType by coll and viciouscal.
import { definePluginSettings } from "@api/Settings";
import definePlugin, { OptionType } from "@utils/types";

const settings = definePluginSettings({
    color: { type: OptionType.STRING, default: "#e3e5e8", description: "Caret color (six-digit hex)", onChange: schedule },
    width: { type: OptionType.SLIDER, default: 2, description: "Caret width in pixels", markers: [1,2,3,4], onChange: schedule },
    delay: { type: OptionType.SLIDER, default: 65, description: "Transition time in milliseconds", markers: [0,30,60,90,120,150], onChange: schedule },
    linear: { type: OptionType.BOOLEAN, default: false, description: "Use linear movement", onChange: schedule },
});

let caret: HTMLDivElement | undefined;
let style: HTMLStyleElement | undefined;
let frame = 0;
let editor: Element | undefined;

function hide() {
    editor?.removeAttribute("data-hc-caret");
    editor = undefined;
    if (caret) caret.hidden = true;
}

function position() {
    frame = 0;
    const target = document.activeElement;
    const selection = document.getSelection();
    if (!caret || !document.hasFocus() || !target?.matches('[data-slate-editor="true"]')
        || !selection?.rangeCount || !selection.isCollapsed || !target.contains(selection.anchorNode)) return hide();
    const rect = selection.getRangeAt(0).getBoundingClientRect();
    const bounds = target.getBoundingClientRect();
    if (!rect.height || rect.bottom < bounds.top || rect.top > bounds.bottom) return hide();
    const { color, width, delay, linear } = settings.store;
    const immediate = editor !== target || window.matchMedia("(prefers-reduced-motion: reduce)").matches;
    if (editor !== target) hide();
    editor = target;
    editor.setAttribute("data-hc-caret", "");
    caret.hidden = false;
    caret.style.width = Math.max(1, Math.min(4, width)) + "px";
    caret.style.height = rect.height + "px";
    caret.style.backgroundColor = /^#[a-f0-9]{6}$/i.test(color) ? color : "#e3e5e8";
    caret.style.transition = immediate ? "none" : `transform ${Number(delay)}ms ${linear ? "linear" : "ease-out"}`;
    caret.style.transform = `translate(${rect.left}px,${rect.top}px)`;
}

function schedule() {
    if (!caret || frame) return;
    frame = requestAnimationFrame(position);
}

const events = ["selectionchange", "focusin", "focusout", "input", "scroll", "resize"];

export default definePlugin({
    name: "SmoothType",
    description: "Customize the chat caret color, width and movement. Reduced motion keeps the caret stationary between updates.",
    authors: [{ name: "coll and viciouscal", id: 0n }, { name: "HexCord", id: 0n }],
    tags: ["Accessibility","Appearance"],
    settings,
    start() {
        if (caret) return;
        caret = document.body.appendChild(document.createElement("div"));
        caret.style.cssText = "position:fixed;inset:0 auto auto 0;pointer-events:none;z-index:2100";
        caret.setAttribute("aria-hidden", "true");
        style = document.head.appendChild(document.createElement("style"));
        style.textContent = "[data-hc-caret]{caret-color:transparent!important}";
        for (const event of events) window.addEventListener(event, schedule, true);
        window.addEventListener("blur", hide);
        schedule();
    },
    stop() {
        for (const event of events) window.removeEventListener(event, schedule, true);
        window.removeEventListener("blur", hide);
        cancelAnimationFrame(frame);
        frame = 0;
        hide();
        caret?.remove();
        style?.remove();
        style = caret = undefined;
    }
});
