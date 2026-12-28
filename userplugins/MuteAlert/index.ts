/*
 * Vencord, a Discord client mod
 * Copyright (c) 2026 Vendicated and contributors
 * SPDX-License-Identifier: GPL-3.0-or-later
 */
// Adapted for HexCord from TestCord's MuteAlert by FawazT.
import { definePluginSettings } from "@api/Settings";
import definePlugin, { OptionType } from "@utils/types";
import { MediaEngineStore, SelectedChannelStore, showToast, VoiceStateStore } from "@webpack/common";

const settings = definePluginSettings({
    delay: {
        type: OptionType.NUMBER, default: 120, description: "Minimum seconds between reminders",
        isValid: (n: number) => Number.isInteger(n) && n >= 1 && n <= 3600 || "Use 1 to 3600 seconds."
    },
    alone: { type: OptionType.BOOLEAN, default: false, description: "Also remind me when alone in a call" },
    volume: {
        type: OptionType.SLIDER, markers: [0, 25, 50, 75, 100], default: 0,
        description: "Reminder tone volume. Set to zero for visual reminders only."
    }
});

let audio: AudioContext | undefined;
let last = -Infinity;
let speaking = false;

function check() {
    const active = MediaEngineStore.getSpeakingWhileMuted();
    if (active === speaking) return;
    speaking = active;
    const channel = SelectedChannelStore.getVoiceChannelId();
    if (!active || !channel || MediaEngineStore.isSelfDeaf()) return;
    if (!settings.store.alone && Object.keys(VoiceStateStore.getVoiceStatesForChannel(channel) ?? {}).length < 2) return;
    const now = performance.now();
    if (now - last < Math.max(1, settings.store.delay) * 1000) return;
    last = now;
    showToast({ text: "You're speaking while muted.", variant: "critical" });
    if (settings.store.volume > 0) {
        try {
            audio ??= new AudioContext();
            const tone = audio.createOscillator();
            const gain = audio.createGain();
            tone.connect(gain).connect(audio.destination);
            gain.gain.value = Math.min(100, settings.store.volume) / 1000;
            gain.gain.linearRampToValueAtTime(0, audio.currentTime + 0.18);
            tone.start();
            tone.stop(audio.currentTime + 0.18);
        } catch (error) {
            console.warn("MuteAlert tone unavailable", error);
        }
    }
}

export default definePlugin({
    name: "MuteAlert",
    description: "Show a reminder and optional tone when Discord detects speech while muted.",
    authors: [{ name: "FawazT", id: 0n }, { name: "HexCord", id: 0n }],
    tags: ["Voice", "Accessibility", "Notifications"],
    settings,
    start() {
        MediaEngineStore.addChangeListener(check);
    },
    stop() {
        MediaEngineStore.removeChangeListener(check);
        last = -Infinity;
        speaking = false;
        audio?.close().catch(error => console.warn("MuteAlert audio shutdown", error));
        audio = undefined;
    }
});
