/*
 * Vencord, a Discord client mod
 * Copyright (c) 2025 Vendicated and contributors
 * SPDX-License-Identifier: GPL-3.0-or-later
 */
// HexCord adaptation of Equicord Equissant.
import definePlugin, { OptionType } from "@utils/types";
import { definePluginSettings } from "@api/Settings";
const settings = definePluginSettings({
    count: { type: OptionType.NUMBER, default: 10, min: 1, max: 1000, description: "Clicks between pastries" },
    sound: { type: OptionType.BOOLEAN, default: true, description: "Say croissant using a local French voice when available" }
});
let count = 0, timer: ReturnType<typeof setTimeout> | undefined, image: HTMLElement | undefined;
function play(e: MouseEvent) {
    if (++count < settings.store.count) return;
    count = 0;
    if (image) return;
    image = document.createElement("span");
    image.setAttribute("aria-hidden", "true");
    image.textContent = "🥐";
    image.style.cssText = "position:fixed;pointer-events:none;z-index:2147483646;font-size:26px";
    image.style.left = Math.max(0, e.clientX - 18) + "px";
    image.style.top = Math.max(0, e.clientY - 38) + "px";
    document.body.append(image);
    timer = setTimeout(clear, 950);
    if (!settings.store.sound || !window.speechSynthesis || speechSynthesis.speaking || speechSynthesis.pending) return;
    const voice = speechSynthesis.getVoices().find(v => v.localService && v.lang.startsWith("fr"));
    if (!voice) return;
    const cue = new SpeechSynthesisUtterance("croissant");
    cue.voice = voice;
    speechSynthesis.speak(cue);
}
function clear() { image?.remove(); image = undefined; clearTimeout(timer); }

export default definePlugin({
    name: "Equissant",
    description: "Play a spoken croissant cue and show a small pastry every chosen number of clicks.",
    authors: [{ name: "SomeAspy and thororen", id: 0n }, { name: "HexCord", id: 0n }],
    tags: ["Appearance"],
    settings,
    start() { document.addEventListener("click", play); },
    stop() { document.removeEventListener("click", play); clear(); count = 0; }
});
