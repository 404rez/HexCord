// HexCord adaptation of nightcord · src/nightcordplugins/stealthMode/index.tsx
/*
 * Nightcord, a Discord client mod
 * Copyright (c) 2026 Vendicated and contributors
 * SPDX-License-Identifier: GPL-3.0-or-later
 */
import definePlugin from "@utils/types";
import { showToast } from "@webpack/common";
import style from "./style.css?managed";
function toggle() {
    const hidden = document.body.classList.toggle("hc-hide-actions");
    showToast({ text: hidden ? "Plugin buttons hidden" : "Plugin buttons restored" });
}
function key(e: KeyboardEvent) {
    if (e.code === "KeyH" && e.ctrlKey && e.shiftKey && !e.altKey && !e.repeat && !e.defaultPrevented) {
        e.preventDefault();
        toggle();
    }
}

export default definePlugin({
    name: "StealthMode",
    description: "Toggle HexCord chat and message action buttons with Ctrl+Shift+H.",
    authors: [{ name: "Nightcord", id: 0n }, { name: "HexCord", id: 0n }],
    tags: ["Utility"],
    managedStyle: style,
    toolboxActions: { "Toggle plugin buttons": toggle },
    start() { window.addEventListener("keydown", key); },
    stop() {
        window.removeEventListener("keydown", key);
        document.body.classList.remove("hc-hide-actions");
    }
});
