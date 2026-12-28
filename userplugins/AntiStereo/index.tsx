/*
 * Vencord, a Discord client mod
 * Copyright (c) 2024 Vendicated and contributors
 * SPDX-License-Identifier: GPL-3.0-or-later
 */
// HexCord adaptation of TestCord AntiStereo.
import definePlugin, { OptionType } from "@utils/types";
const channels = new Map<AudioDestinationNode, number>();
let restore: (() => void) | undefined;
function mono(node: AudioDestinationNode) {
    if (node.channelCount <= 1 || channels.has(node)) return;
    const count = node.channelCount;
    try { node.channelCount = 1; } catch { return; }
    channels.set(node, count);
    node.context.addEventListener("statechange", prune);
}
function prune() {
    for (const [node] of channels) if (node.context.state === "closed") {
        channels.delete(node);
        node.context.removeEventListener("statechange", prune);
    }
}

export default definePlugin({
    name: "AntiStereo",
    description: "Downmix Discord’s Web Audio outputs to mono. Applies to newly connected browser output nodes, leaving microphone inputs untouched.",
    authors: [{ name: "Bash", id: 0n }, { name: "HexCord", id: 0n }],
    tags: ["Voice"],
    start() {
        if (restore) return;
        const original = AudioNode.prototype.connect;
        let active = true;
        const connect = function (this: AudioNode, ...args: unknown[]) {
            const result = Reflect.apply(original, this, args);
            if (active && args[0] instanceof AudioDestinationNode && args[0].context instanceof AudioContext) mono(args[0]);
            return result;
        } as typeof original;
        AudioNode.prototype.connect = connect;
        restore = () => {
            active = false;
            if (AudioNode.prototype.connect === connect) AudioNode.prototype.connect = original;
        };
    },
    stop() {
        restore?.();
        restore = undefined;
        for (const [node, count] of channels) {
            node.context.removeEventListener("statechange", prune);
            if (node.context.state !== "closed" && node.channelCount === 1) node.channelCount = count;
        }
        channels.clear();
    }
});
