/*
 * Vencord, a Discord client mod
 * Copyright (c) 2025 Vendicated and contributors
 * SPDX-License-Identifier: GPL-3.0-or-later
 */
// HexCord adaptation of Equicord RandomVoice.
import definePlugin, { OptionType } from "@utils/types";
import { Menu, GuildStore, SelectedChannelStore, ChannelStore, PermissionStore, PermissionsBits, RelationshipStore, VoiceStateStore, showToast } from "@webpack/common";
import { definePluginSettings } from "@api/Settings";
import { findByPropsLazy } from "@webpack";

const settings = definePluginSettings({
    min: { type: OptionType.NUMBER, description: "Minimum participants", default: 1, min: 0, max: 100 },
    max: { type: OptionType.NUMBER, description: "Maximum participants (0 for unlimited)", default: 0, min: 0, max: 1000 },
    friends: { type: OptionType.BOOLEAN, description: "Prefer rooms containing friends", default: true },
    stream: { type: OptionType.BOOLEAN, description: "Require a live screen share", default: false },
    video: { type: OptionType.BOOLEAN, description: "Require an active camera", default: false }
});
const actions = findByPropsLazy("selectVoiceChannel", "selectChannel");
function join(guildId: string) {
    const s = settings.store;
    const afk = GuildStore.getGuild(guildId)?.afkChannelId;
    const eligible: string[] = [], preferred: string[] = [];
    for (const channel of Object.values(ChannelStore.getMutableGuildChannelsForGuild(guildId) ?? {})) {
        if (channel.type !== 2 || channel.id === afk || channel.id === SelectedChannelStore.getVoiceChannelId() ||
            channel.isNSFW() || !PermissionStore.can(PermissionsBits.VIEW_CHANNEL, channel) ||
            !PermissionStore.can(PermissionsBits.CONNECT, channel)) continue;
        const users = Object.values(VoiceStateStore.getVoiceStatesForChannel(channel.id) ?? {});
        if (users.length < s.min || (s.max && users.length > s.max) ||
            (channel.userLimit && channel.userLimit <= users.length) || (s.stream && !users.some(u => u.selfStream)) ||
            (s.video && !users.some(u => u.selfVideo))) continue;
        eligible.push(channel.id);
        if (s.friends && users.some(u => RelationshipStore.isFriend(u.userId))) preferred.push(channel.id);
    }
    const ids = preferred.length ? preferred : eligible;
    if (!ids.length) return showToast({ text: "No available voice channels match your filters." });
    actions.selectVoiceChannel(ids[Math.floor(Math.random() * ids.length)]);
}

export default definePlugin({
    name: "RandomVoice",
    description: "Join a random accessible voice channel from a server context menu. Filter by size, stream activity and friends.",
    authors: [{ name: "xijexo, omaw and thororen", id: 0n }, { name: "HexCord", id: 0n }],
    tags: ["Voice"],
    settings,
    contextMenus: { "guild-context"(children, { guild }) {
        if (guild?.id) children.push(<Menu.MenuItem id="hc-random-voice" label="Join random voice channel" action={() => join(guild.id)}/>);
    } }
});
