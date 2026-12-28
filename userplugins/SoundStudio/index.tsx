/*
 * Kittycord, a Discord client mod
 * Copyright (c) 2026 Vendicated and contributors
 * SPDX-License-Identifier: GPL-3.0-or-later
 */
// HexCord adaptation of Kittycord SoundStudio.
import definePlugin, { OptionType } from "@utils/types";
import { ChannelStore, UserStore, SelectedChannelStore, RelationshipStore, UserGuildSettingsStore, PresenceStore, Menu } from "@webpack/common";
import { definePluginSettings } from "@api/Settings";
const settings = definePluginSettings({
    volume: { type: OptionType.SLIDER, markers: [0, 10, 25, 50, 75, 100], default: 25, description: "Cue volume" },

    rules: { type: OptionType.CUSTOM, default: {} as Record<string, number> },
    active: { type: OptionType.BOOLEAN, default: false, description: "Include the open channel" },
    mentions: { type: OptionType.BOOLEAN, default: true, description: "Only direct mentions for server channels" }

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

function pick(key: string) {
    return <Menu.MenuItem id="hc-sound-rule" label="Message cue">
        {Object.entries({ Low: 310, Medium: 500, High: 840, Remove: 0 }).map(([label, hz]) =>
            <Menu.MenuItem id={"hc-cue-" + hz} key={label} label={label} action={() => {
                const rules = { ...settings.store.rules };
                if (hz) { rules[key] = hz; chirp(hz); }
                else delete rules[key];
                settings.store.rules = rules;
            }}/>)}
    </Menu.MenuItem>;
}

export default definePlugin({
    name: "SoundStudio",
    description: "Set individual message cues for people, channels and servers through context menus. Honors mute and DND.",
    authors: [{ name: "Kittycord", id: 0n }, { name: "HexCord", id: 0n }],
    tags: ["Voice"],
    settings,
    contextMenus: {
        "user-context"(children, { user }) { if (user?.id) children.push(pick("u" + user.id)); },
        "channel-context"(children, { channel }) { if (channel?.id) children.push(pick("c" + channel.id)); },
        "guild-context"(children, { guild }) { if (guild?.id) children.push(pick("g" + guild.id)); }
    },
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
            if (!settings.store.active && id === SelectedChannelStore.getChannelId()) return;
            if (settings.store.mentions && channel.guild_id && !message.mentions?.some(u => (typeof u === "string" ? u : u.id) === me)) return;
            const rules = settings.store.rules;
            const hz = rules["u" + message.author.id] || rules["c" + id] || rules["g" + channel.guild_id];
            if (!hz) return;
            chirp(hz);
            last = Date.now();
        }
    },
    stop() { last = 0; void ctx?.close(); ctx = undefined; }
});
