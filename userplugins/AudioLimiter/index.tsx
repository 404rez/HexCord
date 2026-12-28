/*
 * Vencord, a Discord client mod
 * Copyright (c) 2026 Vendicated and contributors
 * SPDX-License-Identifier: GPL-3.0-or-later
 */
// HexCord adaptation of evencord AudioLimiter.
import definePlugin, { OptionType } from "@utils/types";
import { definePluginSettings } from "@api/Settings";
import { webOutputs } from "./outputs";
const settings = definePluginSettings({
    threshold: { type: OptionType.SLIDER, markers: [-30, -24, -18, -12, -6, -3], default: -12, description: "Compression threshold (dB)" },
    attack: { type: OptionType.SLIDER, markers: [1, 3, 5, 10, 20], default: 3, description: "Attack (ms)" }
});
const nodes = new Map<GainNode, DynamicsCompressorNode>();
let timer: ReturnType<typeof setInterval> | undefined;
function release(gain: GainNode) {
    const compressor = nodes.get(gain)!;
    nodes.delete(gain);
    compressor.disconnect();
    try { gain.disconnect(compressor); } catch { return; } // Engine already detached this output.
    if (gain.context.state !== "closed") gain.connect(gain.context.destination);
}
function tick() {
    const current = new Set<GainNode>();
    for (const { gainNode: gain, audioContext: ctx } of webOutputs().values()) {
        if (!gain || gain.context !== ctx) continue;
        current.add(gain);
        let compressor = nodes.get(gain);
        if (!compressor) {
            // Only replace an existing direct connection. Never create an alternate unmuted microphone path.
            try { gain.disconnect(ctx.destination); } catch { continue; }
            try {
                compressor = ctx.createDynamicsCompressor();
                compressor.knee.value = 0;
                compressor.ratio.value = 20;
                compressor.release.value = 0.1;
                compressor.connect(ctx.destination);
                gain.connect(compressor);
                nodes.set(gain, compressor);
            } catch {
                compressor?.disconnect();
                gain.connect(ctx.destination);
                continue;
            }
        }
        compressor.threshold.value = settings.store.threshold;
        compressor.attack.value = settings.store.attack / 1000;
    }
    for (const gain of nodes.keys()) if (!current.has(gain)) release(gain);
}

export default definePlugin({
    name: "AudioLimiter",
    description: "Apply a configurable peak compressor to browser call outputs routed directly through Web Audio gain nodes.",
    authors: [{ name: "mushzi", id: 0n }, { name: "HexCord", id: 0n }],
    tags: ["Voice"],
    settings,
    start() { timer ??= setInterval(tick, 1000); },
    stop() { clearInterval(timer); timer = undefined; for (const gain of nodes.keys()) release(gain); }
});
