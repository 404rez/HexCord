/*
 * Vencord, a Discord client mod
 * Copyright (c) 2026 Vendicated and contributors
 * SPDX-License-Identifier: GPL-3.0-or-later
 */
// HexCord adaptation of TestCord AutoScroll by x2b.
import { definePluginSettings } from "@api/Settings";
import definePlugin, { OptionType } from "@utils/types";

const settings = definePluginSettings({
    speed: { type: OptionType.SLIDER, default: 10, description: "Scroll speed", markers: [1,5,10,15,20] },
    vertical: { type: OptionType.BOOLEAN, default: true, description: "Only scroll vertically" },
    constant: { type: OptionType.BOOLEAN, default: false, description: "Use constant speed outside the center" },
    smooth: { type: OptionType.SLIDER, default: 5, description: "Smoothing", markers: [0,2,5,8,10] },
});

let marker: HTMLDivElement | undefined;
let frame = 0;
let dx = 0, dy = 0, x = 0, y = 0;

function move(e: MouseEvent) {
    dx = e.clientX - x;
    dy = e.clientY - y;
}

function end() {
    cancelAnimationFrame(frame);
    marker?.remove();
    marker = undefined;
    window.removeEventListener("mousemove", move);
    window.removeEventListener("wheel", end, true);
    window.removeEventListener("blur", end);
    window.removeEventListener("keydown", escape);
}

function escape(event: KeyboardEvent) {
    if (event.key === "Escape") end();
}

function begin(e: MouseEvent) {
    if (marker) return end();
    if (e.button !== 1 || e.defaultPrevented || !(e.target instanceof Element)
        || e.target.closest('a,button,input,textarea,select,[role=button],[contenteditable],img,video,audio,canvas,[class*="imageWrapper_"]')) return;
    let el: Element | null = e.target;
    while (el) {
        const { overflowX, overflowY } = getComputedStyle(el);
        if ((/auto|scroll/.test(overflowY) && el.scrollHeight > el.clientHeight)
            || (!settings.store.vertical && /auto|scroll/.test(overflowX) && el.scrollWidth > el.clientWidth)) break;
        el = el.parentElement;
    }
    if (!el) return;
    e.preventDefault();
    x = e.clientX;
    y = e.clientY;
    dx = dy = 0;
    marker = document.body.appendChild(document.createElement("div"));
    marker.style.cssText = `position:fixed;left:${x - 11}px;top:${y - 11}px;width:20px;height:20px;pointer-events:none;border:1px solid silver;border-radius:50%;background:#15171a99;z-index:2147483640`;
    marker.setAttribute("aria-hidden", "true");
    window.addEventListener("mousemove", move);
    window.addEventListener("wheel", end, true);
    window.addEventListener("blur", end);
    window.addEventListener("keydown", escape);
    let last = performance.now(), vx = 0, vy = 0;
    let px = el.scrollLeft, py = el.scrollTop;
    const tick = (now: number) => {
        if (!el?.isConnected) return end();
        const dt = Math.max(0, Math.min(50, now - last)) / 1000;
        last = now;
        const { speed, constant, smooth, vertical } = settings.store;
        const velocity = (d: number) => Math.abs(d) < 10 ? 0 : (constant ? Math.sign(d) * 50 : d) * speed;
        const factor = smooth ? 1 - Math.exp(-dt * 100 / smooth) : 1;
        vx += (velocity(dx) - vx) * factor;
        vy += (velocity(dy) - vy) * factor;
        px = Math.max(0, Math.min(el.scrollWidth - el.clientWidth, px + vx * dt));
        py = Math.max(0, Math.min(el.scrollHeight - el.clientHeight, py + vy * dt));
        if (!vertical) el.scrollLeft = px;
        el.scrollTop = py;
        frame = requestAnimationFrame(tick);
    };
    frame = requestAnimationFrame(tick);
}

export default definePlugin({
    name: "AutoScroll",
    description: "Middle-click a scrollable surface and move the pointer to scroll. Click or press Escape to stop.",
    authors: [{ name: "x2b", id: 0n }, { name: "HexCord", id: 0n }],
    tags: ["Accessibility","Utility"],
    settings,
    start() { window.addEventListener("mousedown", begin, true); },
    stop() {
        window.removeEventListener("mousedown", begin, true);
        end();
    }
});
