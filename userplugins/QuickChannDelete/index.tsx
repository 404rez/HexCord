/*
 * Argon adaptation for HexCord
 * Copyright (c) 2026 Vendicated and contributors
 * SPDX-License-Identifier: GPL-3.0-or-later
 */
import { Button } from "@components/Button";
import { ChannelStore, closeModal, GuildStore, Modal, openModal, PermissionsBits, PermissionStore, RestAPI, showToast, TextInput, UserStore, useRef, useState } from "@webpack/common";
import definePlugin from "@utils/types";

const key = "hc-review-delete-channel";
let generation = 0;
export function manageable(id: string) {
    const c = ChannelStore.getChannel(id);
    return c?.guild_id && [0, 2, 5, 13, 15, 16].includes(c.type) && PermissionStore.can(PermissionsBits.MANAGE_CHANNELS, c) ? c : undefined;
}
function click(e: MouseEvent) {
    if (!e.altKey || e.ctrlKey || e.shiftKey || e.metaKey || e.button !== 0 || e.defaultPrevented || !(e.target instanceof Element)) return;
    const row = e.target.closest('[data-list-item-id^="channels___"]');
    const id = row?.getAttribute("data-list-item-id")?.slice("channels___".length);
    if (!id || !/^\d{15,20}$/.test(id)) return;
    const source = manageable(id);
    const owner = UserStore.getCurrentUser()?.id;
    if (!source || !owner) return;
    e.preventDefault();
    e.stopPropagation();
    const token = ++generation;
    function Review() {
        const [text, type] = useState("");
        const [busy, lock] = useState(false);
        const pending = useRef(false);
        async function remove() {
            if (pending.current || text !== id || token !== generation || owner !== UserStore.getCurrentUser()?.id) return;
            const channel = manageable(id);
            if (!channel || channel.guild_id !== source?.guild_id || channel.name !== source.name) return;
            pending.current = true;
            lock(true);
            try {
                await RestAPI.del({ url: "/channels/" + id });
                if (token === generation) closeModal(key);
            } catch {
                pending.current = false;
                lock(false);
                showToast({ text: "Unable to delete this channel.", variant: "critical" });
            }
        }
        return <div style={{ color: "var(--text-normal)" }}>
            <p>{GuildStore.getGuild(source!.guild_id)?.name} · {source!.name}</p>
            <p>Deleting a channel and its history is permanent.</p>
            <TextInput label={"Type the channel ID to confirm · " + id} value={text} onChange={type} />
            <Button disabled={busy || text !== id} onClick={remove}>Permanently delete channel</Button>
        </div>;
    }
    openModal(props => <Modal {...props} title="Review channel deletion"><Review /></Modal>, { modalKey: key });
}

export default definePlugin({
    name: "QuickChannDelete",
    description: "Alt-click a manageable server channel to open a deletion review. Type its ID to confirm.",
    authors: [{ name: "Zarak", id: 0n }],
    tags: ["Utility", "Servers"],
    start() { document.addEventListener("click", click, true); },
    stop() { generation++; document.removeEventListener("click", click, true); closeModal(key); }
});
