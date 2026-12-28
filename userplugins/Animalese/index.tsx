/*
 * Vencord, a Discord client mod
 * Copyright (c) 2024 Vendicated and contributors
 * SPDX-License-Identifier: GPL-3.0-or-later
 */
// HexCord adaptation of Equicord Animalese.
import definePlugin, { OptionType } from "@utils/types";
import { ChannelStore, UserStore, SelectedChannelStore, RelationshipStore, UserGuildSettingsStore, PresenceStore, Menu } from "@webpack/common";
import { definePluginSettings } from "@api/Settings";
const settings = definePluginSettings({
    volume: { type: OptionType.SLIDER, markers: [0, 10, 25, 50, 75, 100], default: 25, description: "Cue volume" },

    own: { type: OptionType.BOOLEAN, description: "Include your messages", default: false },
    pitch: { type: OptionType.SLIDER, description: "Base pitch", markers: [220, 330, 440, 550, 660], default: 330 },
    speed: { type: OptionType.SLIDER, description: "Milliseconds per character", markers: [35, 50, 65, 80], default: 50 },
    limit: { type: OptionType.SLIDER, description: "Ignore longer messages", markers: [20, 40, 60, 100], default: 60 }

});
let ctx: AudioContext | undefined;
let last = 0;
function chirp(hz: number, offset = 0, duration = 0.14) {
    ctx ??= new AudioContext();
    const osc = ctx.createOscillator(), gain = ctx.createGain();
    const time = ctx.currentTime + offset;
    osc.frequency.value = hz;
    osc.frequency.exponentialRampToValueAtTime(hz * 1.15, time + duration);
    gain.gain.value = Math.max(0.0001, settings.store.volume / 650);
    gain.gain.exponentialRampToValueAtTime(0.0001, time + duration);
    osc.connect(gain).connect(ctx.destination);
    osc.start(time);
    osc.stop(time + duration);
}

export default definePlugin({
    name: "Animalese",
    description: "Turn short chat messages into local speech-like chirps with adjustable pitch and pacing.",
    authors: [{ name: "ryanamay and Mocha", id: 0n }, { name: "HexCord", id: 0n }],
    tags: ["Voice"],
    settings,
    flux: {
        MESSAGE_CREATE({ optimistic, message }) {
            const id = message?.channel_id;
            const channel = id && ChannelStore.getChannel(id);
            const me = UserStore.getCurrentUser()?.id;
            if (optimistic || !me || !channel || !message.author || message.author.bot || message.state === "SENDING" ||
                PresenceStore.getStatus(me) === "dnd" || UserGuildSettingsStore.isGuildOrCategoryOrChannelMuted(channel.guild_id ?? null, id) ||
                RelationshipStore.isBlockedOrIgnored(message.author.id) || !settings.store.volume || Date.now() - last < 1200) return;
            if (!settings.store.own && me === message.author.id) return;
            const text = message.content ?? "";
            if (!text || id !== SelectedChannelStore.getChannelId() || text.length > settings.store.limit || /https?:\/\//i.test(text)) return;
            const step = settings.store.speed / 1000;
            Array.from(text as string).slice(0, 15).forEach((letter, i) => {
                if (letter.trim()) chirp(settings.store.pitch + letter.charCodeAt(0) % 310, step * i, step);
            });
            last = Date.now();
        }
    },
    stop() { last = 0; void ctx?.close(); ctx = undefined; }
});
