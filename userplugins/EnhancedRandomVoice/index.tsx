/*
 * Nightcord, a Discord client mod
 * Copyright (c) 2026 Vendicated and contributors
 * SPDX-License-Identifier: GPL-3.0-or-later
 */
// HexCord adaptation of nightcord EnhancedRandomVoice.
import definePlugin, { OptionType } from "@utils/types";
import { GuildStore, ChannelStore, SelectedChannelStore, PermissionStore, PermissionsBits, RelationshipStore, VoiceStateStore, showToast } from "@webpack/common";
import { definePluginSettings } from "@api/Settings";
import { findByPropsLazy } from "@webpack";
const settings = definePluginSettings({
    unmuted: { type: OptionType.NUMBER, min: 1, max: 99, default: 1, description: "Minimum number of unmuted participants" },
    blocked: { type: OptionType.BOOLEAN, default: true, description: "Skip calls with blocked users" }
});
const actions = findByPropsLazy("selectVoiceChannel", "selectChannel");
const visited = new Set<string>();
let previous = "";
function nextRoom() {
    const current = SelectedChannelStore.getVoiceChannelId(), guild = current && ChannelStore.getChannel(current)?.guild_id;
    if (!guild) return showToast({ text: "Join a server call first" });
    if (guild !== previous) { visited.clear(); previous = guild; }
    visited.add(current);
    const afk = GuildStore.getGuild(guild)?.afkChannelId;
    const rooms = Object.values(ChannelStore.getMutableGuildChannelsForGuild(guild) ?? {}).filter(c => {
        if (c.type !== 2 || c.id === afk || c.id === current || c.isNSFW() ||
            !PermissionStore.can(PermissionsBits.VIEW_CHANNEL, c) || !PermissionStore.can(PermissionsBits.CONNECT, c)) return false;
        const users = Object.values(VoiceStateStore.getVoiceStatesForChannel(c.id) ?? {});
        if (c.userLimit && users.length >= c.userLimit || settings.store.blocked && users.some(s => RelationshipStore.isBlocked(s.userId))) return false;
        return users.filter(s => !s.mute && !s.selfMute && !s.deaf && !s.selfDeaf && !s.suppress).length >= settings.store.unmuted;
    });
    if (!rooms.length) return showToast({ text: "No other active rooms available" });
    let candidates = rooms.filter(c => !visited.has(c.id));
    if (!candidates.length) { visited.clear(); visited.add(current); candidates = rooms; }
    const target = candidates[Math.floor(Math.random() * candidates.length)].id;
    // The host may not have dispatched the selection before another invocation.
    visited.add(target);
    actions.selectVoiceChannel(target);
}

export default definePlugin({
    name: "EnhancedRandomVoice",
    description: "Cycle through active calls without repeats from the toolbox. Skip full, AFK and silent rooms and optionally avoid blocked users.",
    authors: [{ name: "Zeytox", id: 0n }, { name: "HexCord", id: 0n }],
    tags: ["Voice"],
    settings,
    toolboxActions: { "Cycle to another active call": nextRoom },
    flux: { LOGOUT() { visited.clear(); } },
    stop() { visited.clear(); }
});
