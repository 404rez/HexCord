// HexCord port of Equicord / src/equicordplugins/ghosted/index.tsx
/*
 * Vencord, a Discord client mod
 * Copyright (c) 2025 Vendicated and contributors
 * SPDX-License-Identifier: GPL-3.0-or-later
 */
import definePlugin, { OptionType } from "@utils/types";
import { definePluginSettings } from "@api/Settings";
import { Button } from "@components/Button";
import { addServerListElement, removeServerListElement, ServerListRenderPosition } from "@api/ServerList";
import { ChannelRouter, ChannelStore, MessageStore, Modal, React, RelationshipStore, UserStore, closeModal, openModal } from "@webpack/common";

const settings = definePluginSettings({
    groups: { type: OptionType.BOOLEAN, default: false, description: "Include group chats" },
    bots: { type: OptionType.BOOLEAN, default: false, description: "Include bots" },
    excluded: { type: OptionType.STRING, default: "", description: "Exclude channel IDs, separated by commas" }
});
const key = "hc-ghosted";
const pending = new Map<string, { sender: string; message: string; }>();
const dismissed = new Map<string, string>();
const listeners = new Set<() => void>();
let revision = 0, active = false;
function changed() { revision++; listeners.forEach(fn => fn()); }
function listen(fn: () => void) { listeners.add(fn); return () => { listeners.delete(fn); }; }
function usePending() {
    React.useSyncExternalStore(listen, () => revision);
    const { groups, bots, excluded } = settings.use(["groups", "bots", "excluded"]);
    const excludedIds = new Set(excluded.split(",").map(x => x.trim()));
    return [...pending].filter(([id, row]) => !excludedIds.has(id) && (groups || ChannelStore.getChannel(id)?.type === 1) &&
        (bots || !UserStore.getUser(row.sender)?.bot) && !RelationshipStore.isBlocked(row.sender));
}
export function receive(msg: any, silent = false) {
    const id = msg?.channel_id;
    if (!active || !id || !msg.author?.id || ![0,19].includes(msg.type) || ![1,3].includes(ChannelStore.getChannel(id)?.type)) return;
    if (msg.author.id === UserStore.getCurrentUser()?.id) { pending.delete(id); dismissed.delete(id); }
    else if (dismissed.get(id) !== msg.id) pending.set(id, { sender: msg.author.id, message: msg.id });
    if (!silent) changed();
}
function reset() { pending.clear(); dismissed.clear(); changed(); }
function seed() {
    reset();
    for (const c of ChannelStore.getSortedPrivateChannels()) receive(MessageStore.getMessages(c.id)?._array?.at(-1), true);
    changed();
}
function List() {
    const rows = usePending();
    return <div>{!rows.length && <p>No unanswered loaded DMs.</p>}
        {rows.map(([id, row]) => <div key={id} style={{ display: "flex", gap: 8, marginBottom: 8 }}>
            <Button onClick={() => { closeModal(key); ChannelRouter.transitionToChannel(id); }}>
                {ChannelStore.getChannel(id)?.name || UserStore.getUser(row.sender)?.username || id}
            </Button>
            <Button variant="secondary" onClick={() => { dismissed.set(id, row.message); pending.delete(id); changed(); }}>Dismiss</Button>
        </div>)}
    </div>;
}
function open() { openModal(props => <Modal {...props} title="Unanswered DMs"><List/></Modal>, { modalKey: key }); }
function Indicator() {
    const n = usePending().length;
    return n ? <button style={{ color: "var(--text-normal)", paddingBlock: 6 }} aria-label={n + " unanswered DMs"} onClick={open}>👻 {n}</button> : null;
}

export default definePlugin({
    name: "Ghosted",
    description: "See a ghost counter for unanswered DMs in the server rail. Open a conversation or dismiss reminders individually.",
    authors: [{ name: "vei, sadan, justjxke and iamme", id: 0n }, { name: "HexCord", id: 0n }],
    tags: ["Friends"],
    settings, dependencies: ["ServerListAPI"],
    toolboxActions: { "Unanswered DMs": open },
    start() { active = true; seed(); addServerListElement(ServerListRenderPosition.Above, Indicator); },
    stop() {
        active = false;
        removeServerListElement(ServerListRenderPosition.Above, Indicator);
        closeModal(key);
        reset();
    },
    flux: {
        LOGOUT: reset,
        CONNECTION_OPEN: seed,
        MESSAGE_CREATE({ message, optimistic }) { if (!optimistic) receive(message); },
        MESSAGE_DELETE({ id, channelId }) { if (pending.get(channelId)?.message === id) { pending.delete(channelId); changed(); } },
        CHANNEL_DELETE({ channel }) { pending.delete(channel?.id); dismissed.delete(channel?.id); changed(); }
    }
});
