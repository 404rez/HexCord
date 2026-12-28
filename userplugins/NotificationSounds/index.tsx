// HexCord adaptation of TestCord · src/testcordplugins/notificationSounds/index.tsx
/*
 * Vencord, a Discord client mod
 * Copyright (c) 2026 Vendicated and contributors, visiuun
 * SPDX-License-Identifier: GPL-3.0-or-later
 */
import definePlugin, { OptionType } from "@utils/types";
import { definePluginSettings } from "@api/Settings";
import { inspect } from "../../prismdock/alerts09";
import { ChannelStore, GuildMemberStore, StreamerModeStore } from "@webpack/common";
function sound(description: string, value: number) {
    return { type: OptionType.SELECT as const, description,
        options: ["Silent", "Low", "Medium", "High", "Bright"].map((label,i) => ({ label, value: i, default: i === value })) };
}
const settings = definePluginSettings({
    dm: sound("Direct messages", 2),
    group: sound("Group messages", 1),
    ping: sound("Direct mentions", 3),
    reply: sound("Reply pings", 4),
    role: sound("Role mentions", 0),
    everyone: sound("Everyone or here", 0),
    volume: { type: OptionType.NUMBER, min: 0, max: 100, default: 20, description: "Cue volume in percent" }
});
let audio: AudioContext | undefined;
let last = -Infinity;
function play(tone: number) {
    if (!tone || performance.now() - last < 650) return;
    last = performance.now();
    const ctx = audio ??= new AudioContext();
    const beep = ctx.createOscillator(), volume = ctx.createGain();
    beep.frequency.value = 230 + 135 * tone;
    const t = ctx.currentTime;
    volume.gain.setValueAtTime(0,t);
    volume.gain.linearRampToValueAtTime(Math.min(1, settings.store.volume / 100) * 0.2, t + 0.01);
    volume.gain.linearRampToValueAtTime(0, t + 0.18);
    beep.connect(volume).connect(ctx.destination);
    beep.start(t);
    beep.stop(t + 0.2);
}

export default definePlugin({
    name: "NotificationSounds",
    description: "Add local sound cues for messages, replies and mentions with per-category controls.",
    authors: [{ name: "visiuun", id: 0n }, { name: "HexCord", id: 0n }],
    tags: ["Utility"],
    settings,
    stop() { void audio?.close(); audio = undefined; last = -Infinity; },
    flux: {
        MESSAGE_CREATE({ message }) {
            const hit = inspect(message);
            if (!hit || StreamerModeStore.enabled || message.flags & 4096) return;
            const channel = ChannelStore.getChannel(message.channel_id);
            const s = settings.store;
            if (hit.dm) play(channel?.type === 1 ? s.dm : s.group);
            else if (hit.direct) play(message.type === 19 ? s.reply : s.ping);
            else if (message.mention_everyone) play(s.everyone);
            else if (channel?.guild_id && message.mention_roles?.some((id: string) =>
                GuildMemberStore.getMember(channel.guild_id, hit.me)?.roles.includes(id))) play(s.role);
        }
    }
});
