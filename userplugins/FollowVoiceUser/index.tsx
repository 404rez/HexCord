/*
 * Vencord, a Discord client mod
 * Copyright (c) 2025 Vendicated and contributors
 * SPDX-License-Identifier: GPL-3.0-or-later
 */
// HexCord adaptation of Equicord FollowVoiceUser.
import definePlugin, { OptionType } from "@utils/types";
import { RelationshipStore, ChannelStore, SelectedChannelStore, VoiceStateStore, PermissionsBits, PermissionStore, UserStore, Menu } from "@webpack/common";
import { findByPropsLazy } from "@webpack";
const actions = findByPropsLazy("selectVoiceChannel", "selectChannel");
function valid(from: string, id: string) {
    const channel = ChannelStore.getChannel(id);
    return from !== id && SelectedChannelStore.getVoiceChannelId() === from && channel?.type === 2 &&
        channel.guild_id === ChannelStore.getChannel(from)?.guild_id && !channel.isNSFW() &&
        PermissionStore.can(PermissionsBits.VIEW_CHANNEL, channel) && PermissionStore.can(PermissionsBits.CONNECT, channel) &&
        (!channel.userLimit || Object.keys(VoiceStateStore.getVoiceStatesForChannel(id) ?? {}).length < channel.userLimit);
}

let target: string | undefined, room: string | undefined;
function cancel() { target = room = undefined; }
function follow() {
    if (!room || !target || !RelationshipStore.isFriend(target)) return;
    if (room !== SelectedChannelStore.getVoiceChannelId()) return cancel();
    const id = VoiceStateStore.getVoiceStateForUser(target)?.channelId;
    if (id === room) return;
    const allowed = id && valid(room, id);
    cancel();
    if (allowed) actions.selectVoiceChannel(id);
}

export default definePlugin({
    name: "FollowVoiceUser",
    description: "Follow a selected friend between accessible voice channels in the same server for one move.",
    authors: [{ name: "TheArmagan", id: 0n }, { name: "HexCord", id: 0n }],
    tags: ["Voice"],
    contextMenus: { "user-context"(children, { user }) {
        const id = SelectedChannelStore.getVoiceChannelId();
        if (!id || !user || !RelationshipStore.isFriend(user.id) || VoiceStateStore.getVoiceStateForUser(user.id)?.channelId !== id) return;
        children.push(<Menu.MenuCheckboxItem id="hc-follow-once" label="Follow next voice move" checked={target === user.id}
            action={() => { if (target === user.id) cancel(); else { target = user.id; room = id; } }}/>);
    } },
    flux: {
        LOGOUT: cancel,
        VOICE_STATE_UPDATES() { if (target) queueMicrotask(follow); },
        VOICE_CHANNEL_SELECT({ channelId }) { if (room !== channelId) cancel(); }
    },
    stop: cancel
});
