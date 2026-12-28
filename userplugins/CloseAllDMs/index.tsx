/*
 * Kernixcord adaptation for HexCord
 * Copyright (c) 2024 Vendicated and contributors
 * SPDX-License-Identifier: GPL-3.0-or-later
 */
import { Button } from "@components/Button";
import { ChannelStore, closeModal, Modal, openModal, RestAPI, showToast, UserStore, useRef, useState, useStateFromStores } from "@webpack/common";
import definePlugin from "@utils/types";

const key = "hc-close-dms";
let generation = 0;
export function conversations() {
    return ChannelStore.getSortedPrivateChannels().filter(c => c.type === 1)
        .map(c => ({ id: c.id, name: UserStore.getUser(c.recipients[0])?.username || c.id }));
}
function Panel({ token, owner }: { token: number; owner: string; }) {
    const rows = useStateFromStores([ChannelStore], conversations);
    const current = useStateFromStores([UserStore], () => UserStore.getCurrentUser()?.id);
    const [selected, pick] = useState<string[]>([]);
    const [review, ask] = useState(false);
    const [busy, lock] = useState(false);
    const pending = useRef(false);
    if (!owner || current !== owner) return null;
    async function apply() {
        if (pending.current) return;
        pending.current = true;
        lock(true);
        let done = 0;
        try {
            for (const id of selected) {
                if (token !== generation || owner !== UserStore.getCurrentUser()?.id) return;
                if (ChannelStore.getChannel(id)?.type !== 1) continue;
                await RestAPI.del({ url: "/channels/" + id });
                done++;
            }
            showToast({ text: "Closed " + done + " conversations." });
        } catch { showToast({ text: "Stopped after " + done + " conversations.", variant: "critical" }); }
        finally { if (token === generation) closeModal(key); }
    }
    return <div style={{ display: "grid", gap: 8, color: "var(--text-normal)" }}>
        <p>Closing hides conversations from your DM list. Existing messages remain.</p>
        <Button disabled={!selected.length || busy} onClick={() => review ? apply() : ask(true)}>
            {review ? "Confirm close" : "Review"} · {selected.length}
        </Button>
        {review ? <Button variant="secondary" disabled={busy} onClick={() => ask(false)}>Back</Button>
            : <Button variant="secondary" onClick={() => pick(selected.length ? [] : rows.map(r => r.id))}>{selected.length ? "Clear selection" : "Select all"}</Button>}
        {rows.filter(r => !review || selected.includes(r.id)).map(r => <label key={r.id}>
            <input type="checkbox" disabled={review} checked={selected.includes(r.id)} onChange={e => pick(e.target.checked ? [...selected, r.id] : selected.filter(id => id !== r.id))} /> {r.name}
        </label>)}
    </div>;
}
function open() {
    const owner = UserStore.getCurrentUser()?.id;
    const token = ++generation;
    openModal(props => <Modal {...props} title="Close private conversations"><Panel token={token} owner={owner} /></Modal>,
        { modalKey: key, onCloseCallback: () => { if (generation === token) generation++; } });
}

export default definePlugin({
    name: "CloseAllDMs",
    description: "Review private DMs and close selected conversations without leaving group chats or deleting messages.",
    authors: [{ name: "feelslove", id: 0n }],
    tags: ["Utility", "Servers"],
    toolboxActions: { "Close private conversations": open },
    settingsAboutComponent: () => <Button onClick={open}>Review DMs</Button>,
    stop() { generation++; closeModal(key); }
});
