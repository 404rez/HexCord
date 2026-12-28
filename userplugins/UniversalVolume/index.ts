/*
 * Endcord, a Discord client mod
 * Copyright (c) 2026 Vendicated and contributors
 * SPDX-License-Identifier: GPL-3.0-or-later
 */
// Adapted for HexCord from Endcord's UniversalVolume by rootpoi, kraethis and ewlle.
import { definePluginSettings } from "@api/Settings";
import definePlugin, { OptionType } from "@utils/types";
import { findByPropsLazy } from "@webpack";
import { MediaEngineStore, SelectedChannelStore, showToast, UserStore, VoiceStateStore } from "@webpack/common";

const voice = findByPropsLazy("setLocalVolume", "toggleLocalMute") as {
    setLocalVolume(userId: string, value: number): void;
};
const settings = definePluginSettings({
    target: {
        type: OptionType.SLIDER, markers: [0, 25, 50, 75, 100, 150, 200], default: 100,
        description: "Local user volume. Web clients are capped at 100. Manual changes take priority.",
        onChange: schedule
    }
});

const levels = new Map<string, { before: number; applied: number; }>();
let enabled = false;
let queued = false;
let warned = false;

function write(id: string, value: number) {
    try {
        voice.setLocalVolume(id, value);
        return true;
    } catch (error) {
        if (!warned) {
            warned = true;
            console.warn("UniversalVolume failed to set local volume", error);
            showToast({ text: "Could not set local volume. Check participant levels.", variant: "critical" });
        }
        return false;
    }
}

function sync() {
    const channel = enabled && SelectedChannelStore.getVoiceChannelId();
    const self = UserStore.getCurrentUser()?.id;
    const present = new Set(channel && self ? Object.keys(VoiceStateStore.getVoiceStatesForChannel(channel) ?? {}) : []);
    if (self) present.delete(self);
    for (const [id, { before, applied }] of levels) {
        if (present.has(id)) continue;
        if (MediaEngineStore.getLocalVolume(id) === applied && before !== applied) write(id, before);
        levels.delete(id);
    }
    const target = Math.max(0, Math.min(IS_WEB ? 100 : 200, settings.store.target));
    if (!Number.isFinite(target)) return;
    for (const id of present) {
        const previous = levels.get(id);
        const current = MediaEngineStore.getLocalVolume(id);
        if (!Number.isFinite(current) || (previous && previous.applied !== current)) continue;
        if (current === target || write(id, target))
            levels.set(id, { before: previous?.before ?? current, applied: target });
    }
}

// Avoid dispatching another action while the voice stores are handling a Flux update.
function schedule() {
    if (!enabled || queued) return;
    queued = true;
    queueMicrotask(() => {
        queued = false;
        if (enabled) sync();
    });
}

export default definePlugin({
    name: "UniversalVolume",
    description: "Set a shared local voice level for other participants and restore their previous levels on exit.",
    authors: [{ name: "rootpoi, kraethis and ewlle", id: 0n }, { name: "HexCord", id: 0n }],
    tags: ["Voice", "Utility"],
    settings,
    flux: { VOICE_STATE_UPDATES: schedule, VOICE_CHANNEL_SELECT: schedule },
    start() {
        enabled = true;
        warned = false;
        schedule();
    },
    stop() {
        enabled = false;
        sync();
    }
});
