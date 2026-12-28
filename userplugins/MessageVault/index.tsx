/*
 * Endcord adaptation for HexCord
 * Copyright (c) 2026 Vendicated and contributors
 * SPDX-License-Identifier: GPL-3.0-or-later
 */
import { definePluginSettings } from "@api/Settings";
import { Button } from "@components/Button";
import { ChannelStore, closeModal, Modal, NavigationRouter, openModal, PermissionsBits, PermissionStore, RelationshipStore, TextInput, UserStore, useState, useStateFromStores } from "@webpack/common";
import definePlugin, { OptionType } from "@utils/types";

const settings = definePluginSettings({
    servers: { type: OptionType.BOOLEAN, default: true, description: "Index server messages in memory" },
    direct: { type: OptionType.BOOLEAN, default: false, description: "Include direct messages and group chats" },
    limit: { type: OptionType.NUMBER, default: 3000, min: 100, max: 10000, description: "Maximum messages per session" }
});
const key = "hc-message-vault";
interface Row { id: string; channel: string; author: string; text: string; time: number; }
const rows = new Map<string, Row>();
let owner: string | undefined;
function reset() { rows.clear(); owner = undefined; closeModal(key); }
function allowed(channel: string, author: string) {
    const c = ChannelStore.getChannel(channel);
    if (!c || RelationshipStore.isBlocked(author) || RelationshipStore.isIgnored?.(author)) return false;
    return c.guild_id ? settings.store.servers && !c.isNSFW() && PermissionStore.can(PermissionsBits.VIEW_CHANNEL, c)
        && PermissionStore.can(PermissionsBits.READ_MESSAGE_HISTORY, c) : settings.store.direct;
}
export function add(m: any) {
    const current = UserStore.getCurrentUser()?.id;
    if (owner !== current) { rows.clear(); owner = current; }
    if (!current || !m?.id || !m.author?.id || !m.content || !allowed(m.channel_id, m.author.id)) return;
    rows.set(m.id, { id: m.id, channel: m.channel_id, author: m.author.id, text: String(m.content).slice(0, 2000), time: new Date(m.timestamp).getTime() || Date.now() });
    while (rows.size > Math.max(100, settings.store.limit)) rows.delete(rows.keys().next().value!);
}
export function timeline(query: string) {
    if (owner !== UserStore.getCurrentUser()?.id) return [];
    const words = query.toLowerCase().trim().split(/\s+/);
    return [...rows.values()].filter(r => allowed(r.channel, r.author)).map(r => {
        const c = ChannelStore.getChannel(r.channel);
        const label = [new Date(r.time).toISOString().slice(0, 10), c.name || c.id, UserStore.getUser(r.author)?.username || r.author, r.text.includes("||") ? "[Spoiler]" : r.text].join(" · ");
        return { ...r, label, path: "/channels/" + (c.guild_id || "@me") + "/" + c.id + "/" + r.id };
    }).filter(r => words.every(w => r.label.toLowerCase().includes(w))).sort((a, b) => b.time - a.time);
}
function Panel() {
    const [query, search] = useState("");
    const [limit, expand] = useState(40);
    const current = useStateFromStores([UserStore], () => UserStore.getCurrentUser()?.id);
    const results = current === owner ? timeline(query) : [];
    return <div style={{ display: "grid", gap: 8, color: "var(--text-normal)", overflowWrap: "anywhere" }}>
        <TextInput label="Search by date (YYYY-MM-DD), channel, author or text" value={query} onChange={search} />
        <p>{results.length} matches in this session</p>
        <Button variant="secondary" onClick={reset}>Clear session</Button>
        {results.slice(0, limit).map(r => <button key={r.id} style={{ textAlign: "left", color: "inherit", cursor: "pointer", background: "transparent" }}
            onClick={() => { closeModal(key); NavigationRouter.transitionTo(r.path); }}>{r.label}</button>)}
        {limit < results.length && <Button onClick={() => expand(limit + 40)}>Show more</Button>}
    </div>;
}
function open() {
    openModal(props => <Modal {...props} title="Message timeline"><Panel /></Modal>, { modalKey: key });
}

export default definePlugin({
    name: "MessageVault",
    description: "Browse a session timeline of loaded messages across channels. Search by date, author or text. DMs are opt-in.",
    authors: [{ name: "rootpoi", id: 0n }],
    tags: ["Utility", "Servers"],
    settings,
    flux: {
        MESSAGE_CREATE({ message, optimistic }) { if (!optimistic) add(message); },
        LOAD_MESSAGES_SUCCESS({ messages }) { messages?.forEach(add); },
        MESSAGE_UPDATE({ message }) {
            const row = rows.get(message?.id);
            if (row && typeof message.content === "string") row.text = message.content.slice(0, 2000);
        },
        MESSAGE_DELETE({ id }) { rows.delete(id); },
        MESSAGE_DELETE_BULK({ ids }) { ids.forEach(id => rows.delete(id)); },
        LOGOUT: reset
    },
    toolboxActions: { "Message timeline": open },
    settingsAboutComponent: () => <Button onClick={open}>Message timeline</Button>,
    stop: reset
});
