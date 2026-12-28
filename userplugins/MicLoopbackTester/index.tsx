/*
 * Vencord, a Discord client mod
 * Copyright (c) 2025 Vendicated and contributors
 * SPDX-License-Identifier: GPL-3.0-or-later
 */
// HexCord adaptation of Equicord MicLoopbackTester by benjii.
import { definePluginSettings } from "@api/Settings";
import definePlugin, { OptionType } from "@utils/types";
import { findByPropsLazy } from "@webpack";
import { MediaEngineStore, SelectedChannelStore, showToast } from "@webpack/common";

const settings = definePluginSettings({
    duration: { type: OptionType.SLIDER, default: 10, description: "Automatic stop after this many seconds", markers: [5,10,15,20,30] },
    test: {
        type: OptionType.COMPONENT,
        component: () => <div style={{ display: "flex", gap: 16 }}>
            <button type="button" style={{ color: "var(--text-link)" }} onClick={begin}>Start mic test</button>
            <button type="button" style={{ color: "var(--text-link)" }} onClick={end}>Stop test</button>
        </div>
    },
});

const voice = findByPropsLazy("setLoopback") as { setLoopback(reason: string, value: boolean): void; };
let enabled = false;
let active = false;
let timer: number | undefined;

function end() {
    window.clearTimeout(timer);
    if (!active) return;
    try {
        voice.setLoopback("mic_test", false);
        active = false;
    } catch {
        showToast({ text: "Could not stop mic test. Check Voice & Video settings.", variant: "critical" });
    }
}

function begin() {
    if (active) return;
    if (!enabled || SelectedChannelStore.getVoiceChannelId() || MediaEngineStore.getLoopback()) {
        showToast({ text: "Enable MicLoopbackTester and leave calls or other mic tests first.", variant: "critical" });
        return;
    }
    try {
        voice.setLoopback("mic_test", true);
        active = true;
        timer = window.setTimeout(end, Math.min(30, settings.store.duration) * 1000);
    } catch {
        showToast({ text: "Discord microphone test unavailable.", variant: "critical" });
    }
}

export default definePlugin({
    name: "MicLoopbackTester",
    description: "Test microphone playback from plugin settings outside calls. Use headphones to prevent feedback.",
    authors: [{ name: "benjii", id: 0n }, { name: "HexCord", id: 0n }],
    tags: ["Voice","Utility"],
    settings,
    flux: { VOICE_CHANNEL_SELECT() { queueMicrotask(end); }, LOGOUT() { queueMicrotask(end); } },
    start() {
        enabled = true;
        window.addEventListener("blur", end);
    },
    stop() {
        enabled = false;
        window.removeEventListener("blur", end);
        end();
    }
});
