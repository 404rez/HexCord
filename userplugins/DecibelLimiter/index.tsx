/*
 * Vencord, a Discord client mod
 * Copyright (c) 2026 Vendicated and contributors
 * SPDX-License-Identifier: GPL-3.0-or-later
 */
// HexCord adaptation of TestCord DecibelLimiter.
import definePlugin, { OptionType } from "@utils/types";
import { ChannelRTCStore, MediaEngineStore, SelectedChannelStore, UserStore } from "@webpack/common";
import { definePluginSettings } from "@api/Settings";
import { findByPropsLazy } from "@webpack";
import { isPluginEnabled } from "@api/PluginManager";
const actions = findByPropsLazy("setLocalVolume", "toggleLocalMute");
const settings = definePluginSettings({
    threshold: { type: OptionType.SLIDER, markers: [-18, -12, -9, -6, -3, -1], default: -3, description: "Threshold in dB" },
    hold: { type: OptionType.SLIDER, markers: [1, 2, 3, 5, 10], default: 3, description: "Seconds of attenuation after the last peak" },
    reduction: { type: OptionType.SLIDER, markers: [0, 5, 10, 25, 50], default: 10, description: "Percentage of previous volume to retain" }
});
const levels = new Map<string, { before: number; now: number; until: number; }>();
let timer: ReturnType<typeof setInterval> | undefined;
function restore(id: string) {
    const row = levels.get(id);
    levels.delete(id);
    if (row && MediaEngineStore.getLocalVolume(id) === row.now) actions.setLocalVolume(id, row.before);
}
function clear() { for (const id of levels.keys()) restore(id); }
function tick() {
    const room = SelectedChannelStore.getVoiceChannelId();
    if (!room || isPluginEnabled("UniversalVolume") || isPluginEnabled("SoloAudio")) return clear();
    const present = new Set<string>();
    const now = Date.now();
    for (const p of ChannelRTCStore.getParticipants(room)) {
        if (!("voiceDb" in p) || !p.user || p.user.id === UserStore.getCurrentUser()?.id) continue;
        const id = p.user.id;
        present.add(id);
        if (!p.speaking || !Number.isFinite(p.voiceDb) || p.voiceDb < settings.store.threshold) continue;
        const row = levels.get(id);
        const until = now + settings.store.hold * 1000;
        if (row) { row.until = until; continue; }
        const before = MediaEngineStore.getLocalVolume(id);
        if (!(before > 0) || !Number.isFinite(before)) continue;
        const level = Math.round(before * settings.store.reduction / 100);
        actions.setLocalVolume(id, level);
        levels.set(id, { before, now: level, until });
    }
    for (const [id, row] of levels) if (row.until <= now || !present.has(id)) restore(id);
}

export default definePlugin({
    name: "DecibelLimiter",
    description: "Temporarily lower loud participants when Discord reports voice levels above a threshold.",
    authors: [{ name: "Bash", id: 0n }, { name: "HexCord", id: 0n }],
    tags: ["Voice"],
    settings,
    start() { timer ??= setInterval(tick, 200); },
    stop() { clearInterval(timer); timer = undefined; clear(); },
    flux: { LOGOUT: clear }
});
