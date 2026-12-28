/*
 * Endcord, a Discord client mod
 * Copyright (c) 2026 Vendicated and contributors
 * SPDX-License-Identifier: GPL-3.0-or-later
 */
// HexCord adaptation of Endcord PrivacyCurtain by rootpoi, kraethis and ewlle
import { definePluginSettings } from "@api/Settings";
import definePlugin, { OptionType } from "@utils/types";

const settings = definePluginSettings({
    // IdlePage by x2b. Only opaque colors are accepted for the privacy cover.
    caption: {type:OptionType.STRING, default:"HexCord · Move your mouse or press a key to resume", description:"Idle message. Leave empty for a blank screen."},
    color: {type:OptionType.STRING, default:"#121316", description:"Opaque background color (#RRGGBB)", isValid:(value:string)=>/^#[0-9a-f]{6}$/i.test(value)||"Use #RRGGBB."},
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
    const hex=/^#[0-9a-f]{6}$/i.test(settings.store.color)?settings.store.color:"#121316";
    const rgb=[1,3,5].map(i=>parseInt(hex.slice(i,i+2),16)/255).map(v=>v<=0.04045?v/12.92:((v+0.055)/1.055)**2.4);
    cover.style.backgroundColor=hex;
    cover.style.color=rgb[0]*0.2126+rgb[1]*0.7152+rgb[2]*0.0722>0.179?"black":"white";
    cover.textContent=settings.store.caption?.slice(0,160)??"";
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
