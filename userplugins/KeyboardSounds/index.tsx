/*
 * Vencord, a Discord client mod
 * Copyright (c) 2025 Vendicated and contributors
 * SPDX-License-Identifier: GPL-3.0-or-later
 */
// HexCord adaptation of Equicord KeyboardSounds by HypedDomi and Etorix.
import { definePluginSettings } from "@api/Settings";
import definePlugin, { OptionType } from "@utils/types";

const settings = definePluginSettings({
    volume: { type: OptionType.SLIDER, default: 20, description: "Key click volume", markers: [0,20,40,60,80,100] },
    soft: { type: OptionType.BOOLEAN, default: true, description: "Use softer clicks instead of sharp ticks" },
    special: { type: OptionType.BOOLEAN, default: true, description: "Distinct clicks for Enter and Backspace" },
});

let audio: AudioContext | undefined;

function click(event: KeyboardEvent) {
    if (event.repeat || event.isComposing || event.altKey || event.metaKey || event.ctrlKey
        || !(event.target instanceof Element) || !event.target.closest('[data-slate-editor="true"]')) return;
    if (event.key.length !== 1 && !["Enter", "Backspace"].includes(event.key)) return;
    const { volume, soft, special } = settings.store;
    if (!volume) return;
    audio ??= new AudioContext();
    const tone = audio.createOscillator();
    const gain = audio.createGain();
    const now = audio.currentTime;
    const pitch = special && event.key === "Enter" ? 420 : special && event.key === "Backspace" ? 650 : 1000;
    tone.type = soft ? "sine" : "triangle";
    tone.frequency.setValueAtTime(pitch, now);
    tone.frequency.exponentialRampToValueAtTime(110, now + 0.024);
    gain.gain.setValueAtTime(Math.min(100, volume) / 1000, now);
    gain.gain.exponentialRampToValueAtTime(0.0001, now + 0.025);
    tone.connect(gain).connect(audio.destination);
    tone.start(now);
    tone.stop(now + 0.026);
}

export default definePlugin({
    name: "KeyboardSounds",
    description: "Play short synthesized key clicks while typing in chat.",
    authors: [{ name: "HypedDomi and Etorix", id: 0n }, { name: "HexCord", id: 0n }],
    tags: ["Accessibility","Chat"],
    settings,
    start() { document.addEventListener("keydown", click, true); },
    stop() {
        document.removeEventListener("keydown", click, true);
        audio?.close().catch(error => console.warn("KeyboardSounds shutdown", error));
        audio = undefined;
    }
});
