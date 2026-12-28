/*
 * MicPro — Esharq microphone control panel
 * Copyright (c) 2026 LOSTSTR
 * SPDX-License-Identifier: GPL-3.0-or-later
 */
// HexCord adaptation of Esharq MicPro.
import definePlugin, { OptionType } from "@utils/types";
import { SelectedChannelStore, MediaEngineStore, showToast } from "@webpack/common";
import { definePluginSettings } from "@api/Settings";
import { Button } from "@components/Button";
const settings = definePluginSettings({
    disableGain: { type: OptionType.BOOLEAN, description: "Disable automatic gain on supported connections when applying", default: false },
    echo: { type: OptionType.BOOLEAN, description: "Echo cancellation", default: true },
    noise: { type: OptionType.SELECT, description: "Noise processing", options: [
        { label: "Standard", value: "standard", default: true }, { label: "Off", value: "none" },
        { label: "Krisp when supported", value: "krisp" }
    ] },
    threshold: { type: OptionType.SLIDER, markers: [-90, -80, -70, -60, -50, -40, -30, -20], default: -60, description: "Voice activation threshold in dB. Does not change push-to-talk." },
    manual: { type: OptionType.BOOLEAN, description: "Use the manual threshold in voice activity mode", default: false },
    apply: { type: OptionType.COMPONENT, component: () => <div style={{ display: "flex", gap: 8 }}>
        <Button onClick={apply}>Apply to this call</Button>
        <Button variant="secondary" onClick={reset}>Restore Discord settings</Button>
    </div> }
});
type Connection = {
    context: string;
    getConnectionTransportOptions?(): { automaticGainControl?: { enabled:boolean } };
    setAutomaticGainControl?(value: {enabled:boolean}): void;
    setEchoCancellation(value: boolean): void;
    setNoiseSuppression(value: boolean): void;
    setNoiseCancellation(value: boolean): void;
    setInputMode(mode: string, opts: object): void;
};
const active = new Set<Connection>();
const gain = new WeakMap<Connection, { enabled:boolean }>();
const store = MediaEngineStore as any;
function configure(c: Connection, restore: boolean) {
    const { noise, echo, threshold, manual } = settings.store;
    const krisp = noise === "krisp" && store.isNoiseCancellationSupported?.();
    if (c.setAutomaticGainControl && (restore || settings.store.disableGain)) {
        const previous = gain.get(c);
        if (restore && previous) {
            c.setAutomaticGainControl(previous);
            gain.delete(c);
        } else if (!restore) {
            const config = c.getConnectionTransportOptions?.()?.automaticGainControl;
            if (config?.enabled === true) {
                gain.set(c, { ...config });
                c.setAutomaticGainControl({ ...config, enabled: false });
            }
        }
    }
    c.setEchoCancellation(restore ? store.getEchoCancellation() : echo);
    c.setNoiseCancellation(restore ? store.getNoiseCancellation() : !!krisp);
    c.setNoiseSuppression(restore ? store.getNoiseSuppression() : !krisp && noise !== "none");
    const mode = store.getInputMode?.(), options = store.getModeOptions?.();
    if (mode === "VOICE_ACTIVITY" && options && c.setInputMode) {
        c.setInputMode(mode, !restore && manual ? { ...options, vadThreshold: threshold, vadAutoThreshold: false } : options);
    }
}
function reset() {
    for (const connection of active) {
        try { configure(connection, true); } catch { showToast({ text: "Reconnect to restore microphone settings" }); }
    }
    active.clear();
}
let enabled = false;
function apply() {
    if (!enabled) return showToast({ text: "Enable MicPro first" });
    reset();
    if (!SelectedChannelStore.getVoiceChannelId() || !store.getEchoCancellation || !store.getNoiseCancellation || !store.getNoiseSuppression)
        return showToast({ text: "Join a supported desktop call first" });
    try {
        store.getMediaEngine()?.connections?.forEach((connection: Connection) => {
            if (connection.context !== "default" || !connection.setNoiseCancellation ||
                !connection.setNoiseSuppression || !connection.setEchoCancellation) return;
            active.add(connection);
            configure(connection, false);
        });
        showToast({ text: active.size ? "Microphone settings applied" : "No supported microphone connection" });
    } catch { reset(); showToast({ text: "Microphone adjustments unavailable" }); }
}

export default definePlugin({
    name: "MicPro",
    description: "Tune echo suppression, voice activation sensitivity and noise processing for a live desktop call. Restore Discord settings at any time.",
    authors: [{ name: "LOSTSTR", id: 0n }, { name: "HexCord", id: 0n }],
    tags: ["Voice"],
    settings,
    toolboxActions: { "Apply microphone settings": apply, "Restore microphone defaults": reset },
    flux: { VOICE_CHANNEL_SELECT: reset, LOGOUT: reset },
    start() { enabled = true; },
    stop() { enabled = false; reset(); }
});
