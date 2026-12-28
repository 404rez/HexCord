/*
 * Vencord, a Discord client mod
 * Copyright (c) 2024 Vendicated and contributors
 * SPDX-License-Identifier: GPL-3.0-or-later
 */
// HexCord adaptation of TestCord MicSpamGuard.
import definePlugin, { OptionType } from "@utils/types";
import { ChannelRTCStore, MediaEngineStore, RelationshipStore, SelectedChannelStore, UserStore } from "@webpack/common";
import { definePluginSettings } from "@api/Settings";
import { findByPropsLazy } from "@webpack";
import { isPluginEnabled } from "@api/PluginManager";
const volume = findByPropsLazy("setLocalVolume", "toggleLocalMute");
const changes = new Map<string, { before: number; now: number; }>();
const ignored = new Set<string>();
let timer: ReturnType<typeof setInterval> | undefined;
function restore(id: string) {
    const previous = changes.get(id);
    changes.delete(id);
    if (previous && MediaEngineStore.getLocalVolume(id) === previous.now) volume.setLocalVolume(id, previous.before);
}
function adjust(id: string, factor: number) {
    if (ignored.has(id)) return;
    const current = MediaEngineStore.getLocalVolume(id);
    const previous = changes.get(id);
    if (previous && previous.now !== current) { ignored.add(id); changes.delete(id); return; }
    const before = previous?.before ?? current;
    if (!Number.isFinite(before) || before <= 0) return;
    if (factor === 1) return restore(id);
    const now = Math.max(0, Math.min(200, Math.round(before * factor)));
    if (current === now) return;
    volume.setLocalVolume(id, now);
    changes.set(id, { before, now });
}
function clear() {
    for (const id of changes.keys()) restore(id);
    ignored.clear();
    reset();
}

const settings = definePluginSettings({
    target: { type: OptionType.SLIDER, markers: [-32, -26, -20, -14, -8], default: -20, description: "Target speech level (dB)" },
    boost: { type: OptionType.SLIDER, markers: [0, 1, 3, 6], default: 0, description: "Maximum boost for quiet speech (dB)" },
    overload: { type: OptionType.SLIDER, markers: [-6, -3, -1, 0], default: -1, description: "Silence after one second above this level (dB)" },
    friends: { type: OptionType.BOOLEAN, default: true, description: "Leave friends alone" }
});
const rows = new Map<string, { db: number; peaks: number; last: number; }>();
function reset() { rows.clear(); }
function tick() {
    const room = SelectedChannelStore.getVoiceChannelId();
    if (!room || ["UniversalVolume", "SoloAudio", "DecibelLimiter", "StereoGuard", "AudioLimiter"].some(k => isPluginEnabled(k))) return clear();
    const now = Date.now();
    for (const p of ChannelRTCStore.getParticipants(room)) {
        if (!("voiceDb" in p) || !p.user || !p.speaking || !Number.isFinite(p.voiceDb) || p.voiceDb < -48) continue;
        const id = p.user.id;
        if (id === UserStore.getCurrentUser()?.id || settings.store.friends && RelationshipStore.isFriend(id)) continue;
        const row = rows.get(id) ?? { db: p.voiceDb, peaks: 0, last: now };
        row.db += (p.voiceDb - row.db) * 0.22;
        row.peaks = p.voiceDb >= settings.store.overload ? row.peaks + 1 : 0;
        row.last = now;
        rows.set(id, row);
        const delta = Math.min(settings.store.boost, Math.max(-18, (settings.store.target - row.db) * 0.7));
        adjust(id, row.peaks >= 4 ? 0 : 10 ** (delta / 20));
    }
    for (const [id, row] of rows) {
        if (now - row.last > 300) row.peaks = 0;
        if (now - row.last > 2000) { restore(id); rows.delete(id); }
    }
}

export default definePlugin({
    name: "MicSpamGuard",
    description: "Balance sustained speech against a target level and silence persistent overload. Defers to manual changes and other volume plugins.",
    authors: [{ name: "Kurtzon and DavidHiFi", id: 0n }, { name: "HexCord", id: 0n }],
    tags: ["Voice"],
    settings,
    start() { timer ??= setInterval(tick, 250); },
    flux: { VOICE_CHANNEL_SELECT: clear, LOGOUT: clear },
    stop() { clearInterval(timer); timer = undefined; clear(); }
});
