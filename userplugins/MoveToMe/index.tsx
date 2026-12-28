// HexCord port of Kittycord / src/kittycordplugins/moveToMe/index.tsx
/*
 * Kittycord, a Discord client mod
 * Copyright (c) 2026 Vendicated and contributors
 * SPDX-License-Identifier: GPL-3.0-or-later
 */
import definePlugin from "@utils/types";
import { Button } from "@components/Button";
import { ChannelStore, Menu, Modal, PermissionStore, PermissionsBits, RestAPI, SelectedChannelStore, UserStore, VoiceStateStore, closeModal, openModal, showToast } from "@webpack/common";

const key = "hc-move-to-me";
export function destination(id: string) {
    const target = SelectedChannelStore.getVoiceChannelId();
    const from = VoiceStateStore.getVoiceStateForUser(id)?.channelId;
    if (!from || !target || from === target || id === UserStore.getCurrentUser()?.id) return;
    const source = ChannelStore.getChannel(from);
    const room = ChannelStore.getChannel(target);
    if (!source?.guild_id || room?.guild_id !== source.guild_id || room.type !== 2 || source.type !== 2) return;
    if (![source, room].every(c => PermissionStore.can(PermissionsBits.VIEW_CHANNEL, c) &&
        PermissionStore.can(PermissionsBits.MOVE_MEMBERS, c))) return;
    return { source, room };
}

export default definePlugin({
    name: "MoveToMe",
    description: "Move a member to your current voice channel after confirmation and permission checks.",
    authors: [{ name: "Kittycord", id: 0n }, { name: "HexCord", id: 0n }],
    tags: ["Voice", "Servers"],
    contextMenus: {
        "user-context"(items, { user }) {
            const route = user && destination(user.id);
            if (!route) return;
            const { source, room } = route;
            const me = UserStore.getCurrentUser()?.id;
            items.push(<Menu.MenuItem id={key} label="Move to my channel…" action={() =>
                openModal(props => <Modal {...props} title="Move member">
                    <p>Move {user.username} from {source.name} to {room.name}?</p>
                    <Button onClick={async () => {
                        props.onClose();
                        const next = destination(user.id);
                        if (!me || me !== UserStore.getCurrentUser()?.id || next?.source.id !== source.id || next?.room.id !== room.id)
                            return showToast({ text: "Voice channel or permissions changed." });
                        try {
                            await RestAPI.patch({ url: "/guilds/" + room.guild_id + "/members/" + user.id, body: { channel_id: room.id } });
                            showToast({ text: "Member moved." });
                        } catch { showToast({ text: "Discord declined the move.", variant: "critical" }); }
                    }}>Move member</Button>
                </Modal>, { modalKey: key })} />);
        }
    },
    stop() { closeModal(key); }
});
