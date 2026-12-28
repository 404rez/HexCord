// SPDX-License-Identifier: GPL-3.0-or-later
import { MediaEngineStore, SelectedChannelStore, UserStore } from "@webpack/common";

interface Output {
    stream: MediaStream;
    audioContext: AudioContext;
    gainNode?: GainNode;
}
export function webOutputs() {
    const outputs = new Map<string, Output>();
    if (!SelectedChannelStore.getVoiceChannelId()) return outputs;
    const engine = MediaEngineStore.getMediaEngine?.() as any;
    const connections = engine?.connections;
    if (!connections?.[Symbol.iterator]) return outputs;
    for (const c of connections) {
        if (c.context !== "default" || !c.outputs) continue;
        for (const [id, output] of Object.entries(c.outputs) as [string, Output][]) {
            if (!/^\d+$/.test(id) || id === UserStore.getCurrentUser()?.id ||
                !output?.stream?.active || !output.stream.getAudioTracks().length) continue;
            const audioContext = output.audioContext ?? c.audioContext;
            if (audioContext?.state === "running") outputs.set(id, { stream: output.stream, audioContext, gainNode: output.gainNode });
        }
    }
    return outputs;
}
