/*
 * Nightcord, a Discord client mod
 * Copyright (c) 2026 Nightcord contributors
 * SPDX-License-Identifier: GPL-3.0-or-later
 */
// HexCord adaptation of nightcord ScreenFreeze.
import definePlugin, { OptionType } from "@utils/types";
import { showToast } from "@webpack/common";
import { definePluginSettings } from "@api/Settings";
import { observe } from "./tracks";
const settings = definePluginSettings({
    key: { type: OptionType.STRING, default: "J", description: "Letter after Ctrl+Alt", isValid: (s: string) => /^[A-Za-z]$/.test(s) }
});
let stop: (() => void) | undefined, banner: HTMLButtonElement | undefined;
const tracks = new Set<MediaStreamTrack>(), paused = new Set<MediaStreamTrack>();
function resume() {
    for (const t of paused) if (t.readyState === "live") t.enabled = true;
    paused.clear();
    banner?.remove();
    banner = undefined;
}
function toggle() {
    if (paused.size) return resume();
    for (const t of tracks) if (t.enabled && t.readyState === "live") {
        t.enabled = false;
        paused.add(t);
    }
    if (!paused.size) return showToast({ text: "No active browser screen capture found" });
    banner = document.createElement("button");
    banner.textContent = "Screen video paused · Resume";
    banner.style.cssText = "position:fixed;top:8px;left:40%;z-index:2147483645;padding:8px;background:var(--background-base-low,#222);color:var(--text-normal,#fff)";
    banner.onclick = resume;
    document.body.append(banner);
}
function key(e: KeyboardEvent) {
    if (e.ctrlKey && e.altKey && !e.shiftKey && !e.repeat && e.key.toUpperCase() === settings.store.key.toUpperCase()) {
        e.preventDefault();
        toggle();
    }
}

export default definePlugin({
    name: "ScreenFreeze",
    description: "Toggle black video frames on new browser shares with Ctrl+Alt+J. Does not pause shared audio or native captures.",
    authors: [{ name: "Nightcord", id: 0n }, { name: "HexCord", id: 0n }],
    tags: ["Voice"],
    settings,
    toolboxActions: { "Pause or resume browser screen video": toggle },
    start() {
        stop ??= observe("getDisplayMedia", t => {
            tracks.add(t);
            return () => {
                tracks.delete(t);
                if (paused.delete(t) && t.readyState === "live") t.enabled = true;
                if (!paused.size) resume();
            };
        });
        document.addEventListener("keydown", key);
    },
    stop() { document.removeEventListener("keydown", key); resume(); stop?.(); stop = undefined; }
});
