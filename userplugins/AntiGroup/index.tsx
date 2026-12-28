// HexCord port of Kernixcord / src/kernixcordplugins/antiGroup/index.tsx
/*
 * Vencord, a Discord client mod
 * Copyright (c) 2025 Vendicated and contributors
 * SPDX-License-Identifier: GPL-3.0-or-later
 */
import definePlugin, { OptionType } from "@utils/types";
import { definePluginSettings } from "@api/Settings";
import { Button } from "@components/Button";
import { showNotification } from "@api/Notifications";
import { ChannelStore, Modal, RelationshipStore, RestAPI, StreamerModeStore, UserStore, closeModal, openModal, showToast } from "@webpack/common";

const settings = definePluginSettings({
    allowFriends: { type: OptionType.BOOLEAN, default: true, description: "Skip groups owned by your friends" },
    allow: { type: OptionType.STRING, default: "", description: "Skip groups owned by these comma-separated user IDs" }
});
const key = "hc-new-group";
const known = new Set<string>();
let generation = 0;
function seed() {
    generation++;
    known.clear();
    for (const c of ChannelStore.getSortedPrivateChannels()) if (c.type === 3) known.add(c.id);
}
export function eligible(channel: any) {
    const id = channel?.ownerId ?? channel?.owner_id;
    return channel?.type === 3 && !!id && id !== UserStore.getCurrentUser()?.id &&
        !(settings.store.allowFriends && RelationshipStore.isFriend(id)) && !settings.store.allow.split(",").some(s => s.trim() === id);
}
function review(id: string, token: number, me: string) {
    const c = ChannelStore.getChannel(id);
    if (generation !== token || UserStore.getCurrentUser()?.id !== me || !eligible(c)) return;
    openModal(props => <Modal {...props} title="Review new group">
        <p>{c.name || "Unnamed group"} · {c.recipients.length + 1} participants</p>
        <p>Owner · {UserStore.getUser(c.ownerId ?? "")?.username ?? c.ownerId}</p>
        <p>You will need an invitation to return if you leave.</p>
        <Button onClick={props.onClose}>Keep</Button>
        <Button variant="secondary" onClick={async () => {
            props.onClose();
            const current = ChannelStore.getChannel(id);
            if (generation !== token || UserStore.getCurrentUser()?.id !== me || !eligible(current) || c.ownerId !== current.ownerId) return;
            try { await RestAPI.del({ url: "/channels/" + id }); }
            catch { showToast({ text: "Unable to leave this group.", variant: "critical" }); }
        }}>Confirm leaving</Button>
    </Modal>, { modalKey: key });
}
function clear() { generation++; known.clear(); closeModal(key); }

export default definePlugin({
    name: "AntiGroup",
    description: "Review unexpected new group DMs from a local notification. Keep or explicitly confirm leaving the group.",
    authors: [{ name: "feelslove", id: 0n }, { name: "HexCord", id: 0n }],
    tags: ["Privacy"],
    settings, start: seed, stop: clear,
    flux: {
        CONNECTION_OPEN: seed,
        LOGOUT: clear,
        CHANNEL_DELETE({ channel }) { known.delete(channel?.id); },
        CHANNEL_CREATE({ channel }) {
            const me = UserStore.getCurrentUser()?.id;
            if (!me || channel?.type !== 3 || known.has(channel.id)) return;
            known.add(channel.id);
            if (!eligible(channel) || StreamerModeStore.enabled) return;
            const token = generation;
            showNotification({ title: "New group DM", body: "Click to review the owner and decide whether to stay.",
                noPersist: true, onClick: () => review(channel.id, token, me) });
        }
    }
});
