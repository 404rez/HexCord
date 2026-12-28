/*
 * Vencord, a Discord client mod
 * Copyright (c) 2024 Vendicated and contributors
 * SPDX-License-Identifier: GPL-3.0-or-later
 */
// HexCord adaptation of TestCord SoundTriggers.
import definePlugin, { OptionType } from "@utils/types";
import { ChannelStore, UserStore, SelectedChannelStore, RelationshipStore, UserGuildSettingsStore, PresenceStore, Menu } from "@webpack/common";
import { definePluginSettings } from "@api/Settings";
const settings = definePluginSettings({
    volume: { type: OptionType.SLIDER, markers: [0, 10, 25, 50, 75, 100], default: 25, description: "Cue volume" },

    low: { type: OptionType.STRING, default: "🔔", description: "Low cue, comma-separated words or emoji" },
    high: { type: OptionType.STRING, default: "🎉", description: "High cue, comma-separated words or emoji" },
    sensitive: { type: OptionType.BOOLEAN, default: false, description: "Case sensitive" }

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
    name: "SoundTriggers",
    description: "Play a local sound for words and emoji in your active chat. Configure separate low and high cue lists.",
    authors: [{ name: "x2b", id: 0n }, { name: "HexCord", id: 0n }],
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
            if (me === message.author.id) return;
            const text = message.content ?? "";
            if (!text || id !== SelectedChannelStore.getChannelId()) return;
            const norm = (s: string) => settings.store.sensitive ? s : s.toLowerCase();
            const value = norm(text);
            const matches = (list: string) => norm(list).split(",", 50).some(k => k.trim() && value.includes(k.trim()));
            if (matches(settings.store.high)) chirp(870);
            else if (matches(settings.store.low)) chirp(320);
            else return;
            last = Date.now();
        }
    },
    stop() { last = 0; void ctx?.close(); ctx = undefined; }
});
