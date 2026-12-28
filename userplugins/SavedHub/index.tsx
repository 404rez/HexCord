/*
 * Kittycord adaptation for HexCord
 * Copyright (c) 2025 Vendicated and contributors
 * SPDX-License-Identifier: GPL-3.0-or-later
 */
import * as DataStore from "@api/DataStore";
import { Button } from "@components/Button";
import { closeModal, Menu, MessageStore, Modal, NavigationRouter, openModal, showToast, TextInput, UserStore, useState, useStateFromStores } from "@webpack/common";
import definePlugin from "@utils/types";

interface Entry { id: string; channel: string; guild: string; labels?: string[]; author?: string; text?: string; }
type Folders = Record<string, string>;
const modalKey = "hc-saved-hub";
const account = () => UserStore.getCurrentUser()?.id;
let sequence = 0;

export function merge(saved: Entry[], labels: Record<string, Entry>) {
    const rows = new Map(saved.map(item => [item.id, item]));
    for (const [id, entry] of Object.entries(labels))
        rows.set(id, { ...rows.get(id), ...entry, id });
    return [...rows.values()];
}
function error() {
    showToast({ text: "Unable to update local collections.", variant: "critical" });
}
function Hub({ rows, folders, owner }: { rows: Entry[]; folders: Folders; owner: string; }) {
    const [query, search] = useState("");
    const [group, choose] = useState("");
    const [names, set] = useState(folders);
    const [newName, rename] = useState("");
    const user = useStateFromStores([UserStore], account);
    if (owner !== user) return null;
    async function move(id: string, name: string) {
        try {
            let next: Folders = {};
            await DataStore.update<Folders>("hc-collections:" + owner, (old = {}) => {
                next = { ...old };
                if (name) next[id] = name;
                else delete next[id];
                return next;
            });
            set(next);
        } catch { error(); }
    }
    const visible = rows.filter(item => (!group || names[item.id] === group) &&
        [item.author, item.text, ...item.labels ?? [], names[item.id], MessageStore.getMessage(item.channel, item.id)?.content]
            .some(s => s?.toLowerCase().includes(query.toLowerCase()) || !query));
    return <div style={{ color: "var(--text-normal)", display: "grid", gap: 10 }}>
        <TextInput autoFocus value={query} onChange={search} aria-label="Search saved items" placeholder="Search bookmarks, labels or collections" />
        <div style={{ display: "flex", flexWrap: "wrap", gap: 6 }}>
            {["", ...new Set(Object.values(names))].map(name => <Button key={name} size="small" variant={group === name ? "primary" : "secondary"}
                onClick={() => { choose(name); rename(name); }}>{name || "All"}</Button>)}
        </div>
        <TextInput value={newName} onChange={rename} label="Move items into this collection" maxLength={60} placeholder="New or existing collection name" />
        <p role="status">{visible.length} saved items</p>
        {visible.slice(0, 100).map(row => <article key={row.id} style={{ overflowWrap: "anywhere" }}>
            <strong>{row.author || "Tagged message"} · {names[row.id] || "Unfiled"}</strong>
            <p>{row.labels?.join(", ")} {row.text || MessageStore.getMessage(row.channel, row.id)?.content?.slice(0, 140)}</p>
            <div style={{ display: "flex", gap: 6 }}>
                <Button size="small" onClick={() => { closeModal(modalKey); NavigationRouter.transitionTo("/channels/" + row.guild + "/" + row.channel + "/" + row.id); }}>Jump</Button>
                <Button size="small" variant="secondary" disabled={!newName.trim()} onClick={() => move(row.id, newName.trim())}>Move</Button>
                {names[row.id] && <Button size="small" variant="secondary" onClick={() => move(row.id, "")}>Unfile</Button>}
            </div>
        </article>)}
    </div>;
}
async function open() {
    const owner = account();
    const token = ++sequence;
    if (!owner) return;
    try {
        const [saved, tags, folders] = await Promise.all([
            DataStore.get<Entry[]>("hc-bookmarks:" + owner), DataStore.get<Record<string, Entry>>("hc-tags:" + owner),
            DataStore.get<Folders>("hc-collections:" + owner)
        ]);
        if (sequence !== token || owner !== account()) return;
        const rows = merge(saved ?? [], tags ?? {});
        openModal(props => <Modal {...props} title="Saved items" size="md"><Hub rows={rows} folders={folders ?? {}} owner={owner} /></Modal>, { modalKey });
    } catch { error(); }
}

export default definePlugin({
    name: "SavedHub",
    description: "Search bookmarks and tagged messages together and organize them in local collections.",
    authors: [{ name: "Kittycord", id: 0n }],
    tags: ["Utility", "Servers"],
    contextMenus: { message(children) { children.push(<Menu.MenuItem id="hc-saved-hub" label="Saved collections" action={open} />); } },
    toolboxActions: { "Saved collections": open },
    settingsAboutComponent: () => <Button onClick={open}>Saved collections</Button>,
    stop() { sequence++; closeModal(modalKey); }
});
