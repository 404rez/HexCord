/*
 * Endcord, a Discord client mod
 * Copyright (c) 2026 Vendicated and contributors
 * SPDX-License-Identifier: GPL-3.0-or-later
 */
// HexCord adaptation of Endcord PrivacyCurtain by rootpoi, kraethis and ewlle
import { definePluginSettings } from "@api/Settings";
import definePlugin, { OptionType } from "@utils/types";

const settings = definePluginSettings({
    minutes: {
        type: OptionType.NUMBER, default: 5, description: "Minutes of inactivity before covering Discord",
        isValid: (n: number) => Number.isInteger(n) && n >= 1 && n <= 120 || "Choose 1 to 120 minutes.",
        onChange: restart
    },
    whenSwitchingAway: {
        type: OptionType.BOOLEAN, default: false, description: "Also cover Discord on window blur",
        onChange: restart
    }
});

const activity = ["pointermove", "pointerdown", "keydown", "wheel", "touchstart", "focus"];
let cover: HTMLDivElement | undefined;
let timer: number | undefined;
let lastActive = 0;

function show() {
    if (!cover) return;
    window.clearTimeout(timer);
    cover.style.display = "grid";
}

function checkIdle() {
    if (!cover) return;
    const remaining = Math.max(1, Math.min(120, settings.store.minutes || 5)) * 60000 - (Date.now() - lastActive);
    if (remaining > 0) timer = window.setTimeout(checkIdle, remaining);
    else if (Array.from(document.querySelectorAll("video")).some(video => !video.paused && !video.ended)) restart();
    else show();
}

function restart() {
    if (!cover) return;
    cover.style.display = "none";
    lastActive = Date.now();
    window.clearTimeout(timer);
    checkIdle();
}

function wake() {
    if (!cover || (settings.store.whenSwitchingAway && !document.hasFocus())) return;
    if (cover.style.display !== "none") restart();
    else lastActive = Date.now();
}

function blur() {
    if (settings.store.whenSwitchingAway && !document.hasFocus()) show();
}

export default definePlugin({
    name: "PrivacyCurtain",
    description: "Cover Discord after inactivity or when switching windows. Move or press a key to resume.",
    authors: [{ name: "rootpoi, kraethis and ewlle", id: 0n }, { name: "HexCord", id: 0n }],
    tags: ["Privacy"],
    settings,
    start() {
        if (cover) return;
        cover = document.body.appendChild(document.createElement("div"));
        cover.setAttribute("role", "status");
        cover.textContent = "HexCord · Move your mouse or press a key to resume";
        cover.style.cssText = "position:fixed;inset:0;z-index:2147483647;place-items:center;background:#121316;color:#e0e2e7;font:500 16px system-ui;text-align:center;padding:24px";
        for (const event of activity) window.addEventListener(event, wake, { passive: true, capture: true });
        window.addEventListener("blur", blur);
        restart();
        blur();
    },
    stop() {
        for (const event of activity) window.removeEventListener(event, wake, true);
        window.removeEventListener("blur", blur);
        window.clearTimeout(timer);
        cover?.remove();
        cover = undefined;
    }
});
