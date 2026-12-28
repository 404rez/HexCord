/*
 * Endcord, a Discord client mod
 * Copyright (c) 2026 Vendicated and contributors
 * SPDX-License-Identifier: GPL-3.0-or-later
 */
// HexCord adaptation of Endcord FakeLag.
import definePlugin, { OptionType } from "@utils/types";
import { definePluginSettings } from "@api/Settings";
const settings = definePluginSettings({
    key: { type: OptionType.SELECT, description: "Toggle key", options: ["F7","F6","F9","F10"].map(value => ({ value, label: value, default: value === "F7" })) },
    title: { type: OptionType.SELECT, description: "Label", options: ["Connecting","Reconnecting","Starting"].map(value => ({ value, label: value, default: value === "Connecting" })) },
    seconds: { type: OptionType.SLIDER, markers: [0, 3, 5, 10, 15, 30], default: 10, description: "Auto-hide after this many seconds. Zero waits for dismissal." }
});
let screen: HTMLDialogElement | undefined, timer: ReturnType<typeof setTimeout> | undefined;
function hide() {
    clearTimeout(timer);
    screen?.close();
    screen?.remove();
    screen = undefined;
}
function toggle() {
    if (screen) return hide();
    screen = document.createElement("dialog");
    screen.style.cssText = "width:100vw;height:100vh;max-width:none;max-height:none;display:grid;place-content:center;justify-items:center;gap:14px;background:var(--background-base-lowest,#101114);color:var(--text-normal,#eee);border:0";
    const title = document.createElement("h2");
    title.textContent = settings.store.title + "…";
    const close = document.createElement("button");
    close.textContent = "Dismiss simulation · Esc";
    close.style.cssText = "background:transparent;color:inherit;padding:12px";
    close.onclick = hide;
    screen.oncancel = hide;
    screen.append(title, close);
    document.body.append(screen);
    screen.showModal();
    if (settings.store.seconds) timer = setTimeout(hide, settings.store.seconds * 1000);
}
function key(e: KeyboardEvent) {
    if (e.key !== settings.store.key || e.ctrlKey || e.metaKey || e.shiftKey || e.altKey || e.repeat) return;
    e.preventDefault();
    toggle();
}

export default definePlugin({
    name: "FakeLag",
    description: "Toggle a local connecting overlay with F7. Does not change network or call state.",
    authors: [{ name: "ewlle", id: 0n }, { name: "HexCord", id: 0n }],
    tags: ["Appearance"],
    settings,
    start() { document.addEventListener("keydown", key, true); },
    stop() { document.removeEventListener("keydown", key, true); hide(); }
});
