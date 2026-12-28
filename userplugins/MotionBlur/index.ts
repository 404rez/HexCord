/*
 * Endcord, a Discord client mod
 * Copyright (c) 2026 Vendicated and contributors
 * SPDX-License-Identifier: GPL-3.0-or-later
 */
// HexCord adaptation of Endcord MotionBlur by rootpoi
import { definePluginSettings, Settings } from "@api/Settings";
import definePlugin, { OptionType } from "@utils/types";

const settings = definePluginSettings({
    intensity: {
        type: OptionType.NUMBER, default: 1.5, description: "Maximum blur radius in pixels",
        isValid: (n: number) => n > 0 && n <= 6 || "Use a value above 0 and up to 6."
    },
    scroll: { type: OptionType.BOOLEAN, default: true, description: "Blur while scrolling" },
    channels: { type: OptionType.BOOLEAN, default: true, description: "Blur on channel changes" }
});

let motion: MediaQueryList | undefined;
let animation: Animation | undefined;

function cancel() {
    animation?.cancel();
    animation = undefined;
}

function pulse() {
    if (!motion || motion.matches || document.hidden || Settings.plugins.DisableAnimations?.enabled) return;
    const chat = document.querySelector<HTMLElement>('[class*="chatContent_"]');
    if (!chat) return;
    if (animation?.playState === "running" && Number(animation.currentTime) < 70) return;
    cancel();
    const radius = Math.max(0, Math.min(6, settings.store.intensity));
    animation = chat.animate([{ filter: `blur(${radius}px)` }, { filter: "blur(0px)" }], {
        duration: 150, easing: "ease-out"
    });
    animation.onfinish = cancel;
}

function onScroll(event: Event) {
    if (settings.store.scroll && event.target instanceof Element && event.target.closest('[class*="chatContent_"]')) pulse();
}

export default definePlugin({
    name: "MotionBlur",
    description: "Apply adjustable motion blur while scrolling and switching channels. Respects reduced motion.",
    authors: [{ name: "rootpoi", id: 0n }, { name: "HexCord", id: 0n }],
    tags: ["Appearance","Customisation"],
    settings,
    flux: {
        CHANNEL_SELECT() { if (settings.store.channels) pulse(); }
    },
    start() {
        if (motion) return;
        motion = window.matchMedia("(prefers-reduced-motion: reduce)");
        motion.addEventListener("change", cancel);
        window.addEventListener("scroll", onScroll, { passive: true, capture: true });
    },
    stop() {
        window.removeEventListener("scroll", onScroll, true);
        motion?.removeEventListener("change", cancel);
        motion = undefined;
        cancel();
    }
});
