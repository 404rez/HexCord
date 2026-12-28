/*
 * Kernixcord adaptation for HexCord
 * Copyright (c) 2026 Vendicated and contributors
 * SPDX-License-Identifier: GPL-3.0-or-later
 */
import { Button } from "@components/Button";
import { ChannelStore, Menu, RestAPI, UserStore } from "@webpack/common";
import { review } from "../ServerPruner/review";
import definePlugin from "@utils/types";

export function groups() {
    const owner = UserStore.getCurrentUser()?.id;
    return ChannelStore.getSortedPrivateChannels().filter(c => c.type === 3 && c.ownerId !== owner)
        .map(c => {
            const members = c.recipients.map(id => UserStore.getUser(id)?.username || id);
            return { id: c.id, label: c.name || members.join(", ") || c.id,
                detail: "Owner · " + (c.ownerId && UserStore.getUser(c.ownerId)?.username || "Unknown") + " · " + members.join(", ") + ". You need an invitation to return." };
        });
}
const dialog = review("hc-leave-groups", "Review groups you do not own", "Leave group", groups, async id => {
    const channel = ChannelStore.getChannel(id);
    if (channel?.type !== 3 || channel.ownerId === UserStore.getCurrentUser()?.id) throw Error();
    await RestAPI.del({ url: "/channels/" + id });
});

export default definePlugin({
    name: "LeaveAllGroups",
    description: "Review group chats, participants and owners in one place. Confirm each departure separately.",
    authors: [{ name: "feelslove", id: 0n }],
    tags: ["Utility", "Servers"],
    toolboxActions: { "Review group chats": dialog.open },
    settingsAboutComponent: () => <Button onClick={dialog.open}>Review group chats</Button>,
    contextMenus: { "gdm-context"(items) {
        items.push(<Menu.MenuItem id="hc-leave-groups" label="Review group chats" action={dialog.open} />);
    } },
    stop: dialog.stop
});
