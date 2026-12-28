/*
 * Vencord, a Discord client mod
 * Copyright (c) 2026 Vendicated and contributors
 * SPDX-License-Identifier: GPL-3.0-or-later
 */
// HexCord adaptation of evencord FriendsInVoice.
import definePlugin, { OptionType } from "@utils/types";
import { ChannelStore, GuildStore, PermissionStore, PermissionsBits, RelationshipStore, UserStore, VoiceStateStore, useStateFromStores, openModal, closeModal, Modal } from "@webpack/common";
import { findByPropsLazy } from "@webpack";
import { Button } from "@components/Button";
import type { RenderModalProps } from "@vencord/discord-types";

const actions = findByPropsLazy("selectVoiceChannel", "selectChannel");
const key = "hc-friends-in-voice";
function list() {
    return RelationshipStore.getFriendIDs().flatMap(id => {
        const channelId = VoiceStateStore.getVoiceStateForUser(id)?.channelId;
        if (!channelId) return [];
        const channel = ChannelStore.getChannel(channelId);
        if (!channel?.guild_id || !PermissionStore.can(PermissionsBits.VIEW_CHANNEL, channel) ||
            !PermissionStore.can(PermissionsBits.CONNECT, channel)) return [];
        return [{ id, channelId, text: [UserStore.getUser(id)?.username, GuildStore.getGuild(channel.guild_id)?.name, channel.name].filter(Boolean).join(" · ") }];
    });
}
function Directory(props: RenderModalProps) {
    const rows = useStateFromStores([RelationshipStore, VoiceStateStore, ChannelStore, PermissionStore], list);
    return <Modal {...props} title="Friends in voice" size="md">
        <div style={{ display: "grid", gap: 8, maxHeight: "60vh", overflow: "auto" }}>
            {!rows.length && "No friends in visible server calls."}
            {rows.map(row => <Button key={row.id} onClick={() => {
                if (!list().some(r => row.id === r.id && row.channelId === r.channelId)) return;
                props.onClose();
                actions.selectVoiceChannel(row.channelId);
            }}>{row.text}</Button>)}
        </div>
    </Modal>;
}
function open() { openModal(props => <Directory {...props}/>, { modalKey: key }); }

export default definePlugin({
    name: "FriendsInVoice",
    description: "Browse friends in accessible voice channels and join them from the toolbox or settings.",
    authors: [{ name: "LOSTSTR", id: 0n }, { name: "HexCord", id: 0n }],
    tags: ["Voice"],
    settingsAboutComponent: () => <Button onClick={open}>Friends in voice</Button>,
    toolboxActions: { "Friends in voice": open },
    stop() { closeModal(key); }
});
