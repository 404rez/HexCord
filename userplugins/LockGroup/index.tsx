// HexCord port of nightcord / src/nightcordplugins/lockGroup/index.tsx
/*
 * Nightcord, a Discord client mod
 * Copyright (c) 2026 Vendicated and contributors
 * SPDX-License-Identifier: GPL-3.0-or-later
 */
import definePlugin from "@utils/types";
import { Button } from "@components/Button";
import { showNotification } from "@api/Notifications";
import { ChannelStore, Menu, Modal, React, RestAPI, StreamerModeStore, UserStore, closeModal, openModal, showToast } from "@webpack/common";

const key = "hc-group-guard";
const locks = new Map<string, { owner: string; expected: Set<string>; }>();
const listeners = new Set<() => void>();
let revision = 0;
function changed() { revision++; listeners.forEach(fn => fn()); }
function listen(fn: () => void) { listeners.add(fn); return () => { listeners.delete(fn); }; }
function clear() { locks.clear(); closeModal(key); changed(); }
function owned(id: string) {
    const room = ChannelStore.getChannel(id);
    return room?.type === 3 && room.ownerId && room.ownerId === UserStore.getCurrentUser()?.id ? room : null;
}
export function unknown(id: string) {
    const room = owned(id);
    const guard = locks.get(id);
    return room && guard && guard.owner === room.ownerId ? room.recipients.filter(u => u !== guard.owner && !guard.expected.has(u)) : [];
}
export function toggle(id: string) {
    const room = owned(id);
    if (!room?.ownerId) return;
    if (locks.has(id)) locks.delete(id);
    else locks.set(id, { owner: room.ownerId, expected: new Set(room.recipients) });
    changed();
}
function Review({ id }: { id: string; }) {
    React.useSyncExternalStore(listen, () => revision);
    const [confirm, set] = React.useState("");
    const [busy, lock] = React.useState(false);
    const guard = locks.get(id);
    const current = unknown(id);
    async function remove(user: string) {
        if (busy || !guard || guard !== locks.get(id) || !unknown(id).includes(user)) return;
        if (confirm !== user) return set(user);
        lock(true);
        try {
            await RestAPI.del({ url: "/channels/" + id + "/recipients/" + user });
            closeModal(key);
        } catch { showToast({ text: "Discord declined the removal.", variant: "critical" }); }
        finally { lock(false); set(""); }
    }
    return <div>
        <p>New members can already read this group. Approve them or confirm removal individually.</p>
        {!current.length && <p>No unexpected members.</p>}
        {current.map(u => <div key={u}>
            <p>{UserStore.getUser(u)?.username || u} · {u}</p>
            <Button disabled={busy} onClick={() => { guard?.expected.add(u); changed(); }}>Approve</Button>
            <Button disabled={busy} variant="secondary" onClick={() => remove(u)}>
                {u === confirm ? "Confirm removing this member" : "Remove…"}
            </Button>
        </div>)}
    </div>;
}
function open(id: string) {
    if (owned(id) && locks.has(id)) openModal(props =>
        <Modal {...props} title="Group membership"><Review id={id}/></Modal>, { modalKey: key });
}
function menu(items: any[], { channel }: any) {
    const id = channel?.id;
    if (!id || !owned(id)) return;
    items.push(<Menu.MenuCheckboxItem id={key} label="Guard group membership" checked={locks.has(id)} action={() => toggle(id)}/>);
    if (locks.has(id)) items.push(<Menu.MenuItem id="hc-review-members" label="Review new members" action={() => open(id)}/>);
}

export default definePlugin({
    name: "LockGroup",
    description: "Guard groups you own this session. Review unexpected member additions and confirm each removal individually.",
    authors: [{ name: "Bash", id: 0n }, { name: "HexCord", id: 0n }],
    tags: ["Privacy", "Friends"],
    contextMenus: { "gdm-context": menu, "channel-context": menu },
    flux: {
        LOGOUT: clear,
        CHANNEL_DELETE({ channel }) { if (locks.delete(channel?.id)) changed(); },
        MESSAGE_CREATE({ message }) {
            const id = message?.channel_id;
            const guard = locks.get(id);
            if (!guard || !owned(id) || ![1,2].includes(message.type)) return;
            for (const mention of message.mentions ?? []) {
                const uid = typeof mention === "string" ? mention : mention.id;
                if (message.type === 2) guard.expected.delete(uid);
                else if (message.author?.id === guard.owner) guard.expected.add(uid);
            }
            if (message.type === 1 && message.author?.id !== guard.owner && !StreamerModeStore.enabled)
                showNotification({ title: "Group member added", body: "Click to review new members.", noPersist: true,
                    onClick: () => { if (locks.get(id) === guard) open(id); } });
            changed();
        }
    },
    stop: clear
});
