/*
 * Vencord, a Discord client mod
 * Copyright (c) 2024 Vendicated and contributors
 * SPDX-License-Identifier: GPL-3.0-or-later
 */
// HexCord adaptation of TestCord StereoGuard.
import definePlugin, { OptionType } from "@utils/types";
import { MediaEngineStore, RelationshipStore } from "@webpack/common";
import { definePluginSettings } from "@api/Settings";
import { findByPropsLazy } from "@webpack";
import { isPluginEnabled } from "@api/PluginManager";
import { webOutputs } from "../AudioLimiter/outputs";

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
    threshold: { type: OptionType.SLIDER, markers: [-32, -24, -18, -12, -6, -3], default: -12, description: "Minimum side signal relative to center (dB)" },
    hold: { type: OptionType.SLIDER, markers: [1, 3, 5, 10], default: 3, description: "Seconds of centered or quiet audio before restoring volume" },
    friends: { type: OptionType.BOOLEAN, default: true, description: "Exclude friends" }
});
function meter(stream: MediaStream, ctx: AudioContext) {
    const source = ctx.createMediaStreamSource(stream), split = ctx.createChannelSplitter(2);
    const left = ctx.createAnalyser(), right = ctx.createAnalyser();
    left.fftSize = right.fftSize = 1024;
    source.connect(split);
    split.connect(left, 0);
    split.connect(right, 1);
    const l = new Float32Array(1024), r = new Float32Array(1024);
    return {
        stream, count: 0, until: 0,
        wide() {
            left.getFloatTimeDomainData(l);
            right.getFloatTimeDomainData(r);
            let side = 0, center = 0;
            for (let i = 0; i < l.length; i++) {
                side += (l[i] - r[i]) ** 2;
                center += (l[i] + r[i]) ** 2;
            }
            return side + center > 0.2 && side > center * 10 ** (settings.store.threshold / 10);
        },
        disconnect() { source.disconnect(); split.disconnect(); }
    };
}
const taps = new Map<string, ReturnType<typeof meter>>();
function reset() { for (const tap of taps.values()) tap.disconnect(); taps.clear(); }
function tick() {
    if (["SoloAudio", "UniversalVolume", "DecibelLimiter"].some(n => isPluginEnabled(n))) return clear();
    const outputs = webOutputs();
    for (const [id, tap] of taps) if (outputs.get(id)?.stream !== tap.stream || settings.store.friends && RelationshipStore.isFriend(id)) {
        restore(id);
        tap.disconnect();
        taps.delete(id);
    }
    for (const [id, { stream, audioContext }] of outputs) {
        if (settings.store.friends && RelationshipStore.isFriend(id)) continue;
        if (stream.getAudioTracks()[0]?.getSettings().channelCount !== 2) { restore(id); continue; }
        let tap = taps.get(id);
        if (!tap) { tap = meter(stream, audioContext); taps.set(id, tap); }
        tap.count = tap.wide() ? tap.count + 1 : 0;
        if (tap.count >= 4) tap.until = Date.now() + settings.store.hold * 1000;
        adjust(id, tap.until > Date.now() ? 0 : 1);
    }
}

export default definePlugin({
    name: "StereoGuard",
    description: "Temporarily silence sustained off-center stereo in browser voice calls. Skips mono and restores previous volume during quiet.",
    authors: [{ name: "Kurtzon and DavidHiFi", id: 0n }, { name: "HexCord", id: 0n }],
    tags: ["Voice"],
    settings,
    start() { timer ??= setInterval(tick, 250); },
    flux: { VOICE_CHANNEL_SELECT: clear, LOGOUT: clear },
    stop() { clearInterval(timer); timer = undefined; clear(); }
});
