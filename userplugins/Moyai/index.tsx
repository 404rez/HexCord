// SPDX-License-Identifier: GPL-3.0-or-later
// Based on Equicord / Moyai by Megu and Nuckyz. Copyright 2024–2026 Vendicated and contributors.
import { definePluginSettings } from "@api/Settings";
import definePlugin, { OptionType } from "@utils/types";
import { RelationshipStore, SelectedChannelStore, UserStore } from "@webpack/common";

const settings = definePluginSettings({
    volume: { type: OptionType.NUMBER, description: "Impact volume, from 0 to 100.", default: 25 },
    whenUnfocused: { type: OptionType.BOOLEAN, description: "Also play when Discord is unfocused.", default: false },
    ignoreBots: { type: OptionType.BOOLEAN, description: "Ignore bot messages and reactions.", default: true }
});

let audio: AudioContext | undefined;
let last = -Infinity;

function impact(id: string, author: string, emoji: string) {
    if (!author || !emoji || id !== SelectedChannelStore.getChannelId() || RelationshipStore.isBlocked(author)
        || settings.store.ignoreBots && UserStore.getUser(author)?.bot
        || !settings.store.whenUnfocused && !document.hasFocus()
        || !/🗿|<a?:\w*moy?ai\w*:\d+>/i.test(emoji)) return;
    if (performance.now() - last < 650) return;
    last = performance.now();
    const ctx = audio ??= new AudioContext();
    const oscillator = ctx.createOscillator();
    const gain = ctx.createGain();
    const t = ctx.currentTime;
    oscillator.frequency.setValueAtTime(115, t);
    oscillator.frequency.exponentialRampToValueAtTime(32, t + 0.21);
    gain.gain.setValueAtTime(Math.max(0, Math.min(100, settings.store.volume)) / 250, t);
    gain.gain.linearRampToValueAtTime(0, t + 0.26);
    oscillator.connect(gain).connect(ctx.destination);
    oscillator.onended = () => { oscillator.disconnect(); gain.disconnect(); };
    oscillator.start();
    oscillator.stop(t + 0.27);
}

export default definePlugin({
    name: "Moyai",
    description: "Play a short synthesized impact on 🗿 messages and reactions in the selected channel.",
    authors: [{ name: "Megu and Nuckyz", id: 0n }],
    tags: ["Chat", "Fun"],
    settings,
    flux: {
        MESSAGE_CREATE({ optimistic, message, channelId }) {
            if (!optimistic && message?.state !== "SENDING") impact(channelId, message?.author?.id, message?.content);
        },
        MESSAGE_REACTION_ADD({ optimistic, channelId, userId, emoji }) {
            if (!optimistic && emoji?.name) impact(channelId, userId, emoji.id ? "<:" + emoji.name + ":" + emoji.id + ">" : emoji.name);
        }
    },
    stop() {
        void audio?.close();
        audio = undefined;
        last = -Infinity;
    }
});
