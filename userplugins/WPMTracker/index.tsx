/*
 * Vencord, a Discord client mod
 * Copyright (c) 2026 Vendicated and contributors
 * SPDX-License-Identifier: GPL-3.0-or-later
 */
// Adapted for HexCord from TestCord's WPMTracker by TrashCord.
import definePlugin from "@utils/types";
import { Menu, SelectedChannelStore, UserStore } from "@webpack/common";

const times: number[] = [];
const recent = new Map<string, number>();
let active: HTMLElement | undefined;
let badge: HTMLSpanElement | undefined;
let idle: number | undefined;
let pending: { speed: number; channel: string; length: number; expires: number; } | undefined;

function reset() {
    window.clearTimeout(idle);
    times.length = 0;
    badge?.remove();
    active = badge = undefined;
}

function clear() {
    reset();
    pending = undefined;
    recent.clear();
}

function speed() {
    const elapsed = times[times.length - 1] - times[0];
    return elapsed >= 500 ? Math.round((times.length - 1) * 12000 / elapsed) : 0;
}

function input(event: Event) {
    const editor = event.target;
    if (!(event instanceof InputEvent) || !(editor instanceof HTMLElement)
        || !editor.matches('[data-slate-editor="true"]') || event.isComposing) return;
    const wrapper = editor.closest('[class*="channelTextArea"]');
    if (!wrapper) return;
    if (editor !== active) reset();
    active = editor;
    const now = performance.now();
    while (times.length && now - times[0] > 8000) times.shift();
    if (event.inputType === "insertText") {
        const count = Math.min(20, event.data?.length ?? 0);
        for (let i = 0; i < count; i++) times.push(now);
        if (times.length > 500) times.splice(0, times.length - 500);
    } else if (event.inputType.startsWith("delete")) times.pop();
    const rate = speed();
    if (rate && !badge) {
        badge = document.createElement("span");
        badge.style.cssText = "position:absolute;inset-inline-end:8px;bottom:calc(100% + 3px);pointer-events:none;user-select:none;color:var(--text-muted);font:600 12px var(--font-code,monospace)";
        wrapper.append(badge);
    }
    if (badge) badge.textContent = rate ? rate + " WPM" : "";
    window.clearTimeout(idle);
    idle = window.setTimeout(reset, 3000);
}

function keydown(event: KeyboardEvent) {
    if (!active || event.target !== active || event.key !== "Enter" || event.shiftKey || event.isComposing) return;
    const channel = SelectedChannelStore.getChannelId();
    const rate = speed();
    pending = channel && rate ? {
        channel, speed: rate, length: active.textContent?.trim().length ?? 0, expires: performance.now() + 10000
    } : undefined;
    reset();
}

export default definePlugin({
    name: "WPMTracker",
    description: "Display your live typing speed and show recent estimates in your own message menus.",
    authors: [{ name: "TrashCord", id: 0n }, { name: "HexCord", id: 0n }],
    tags: ["Chat", "Utility"],
    contextMenus: {
        message(children, { message }) {
            if (!message || message.author?.id !== UserStore.getCurrentUser()?.id) return;
            const rate = recent.get(message.id);
            if (rate) children.push(<Menu.MenuItem id="hc-wpm" label={`Typing estimate: ${rate} WPM`} disabled />);
        }
    },
    flux: {
        LOGOUT: clear,
        CONNECTION_OPEN: clear,
        MESSAGE_CREATE({ message }) {
            if (!pending || !message?.id || message.author?.id !== UserStore.getCurrentUser()?.id
                || message.channel_id !== pending.channel) return;
            if (performance.now() <= pending.expires && message.content?.trim().length === pending.length) {
                recent.set(message.id, pending.speed);
                if (recent.size > 500) recent.delete(recent.keys().next().value!);
            }
            pending = undefined;
        }
    },
    start() {
        document.addEventListener("input", input, true);
        document.addEventListener("keydown", keydown, true);
    },
    stop() {
        document.removeEventListener("input", input, true);
        document.removeEventListener("keydown", keydown, true);
        clear();
    }
});
