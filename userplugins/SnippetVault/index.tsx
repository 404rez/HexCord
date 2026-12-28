/*
 * Argon adaptation for HexCord
 * Copyright (c) 2026 Vendicated and contributors
 * SPDX-License-Identifier: GPL-3.0-or-later
 */
import * as DataStore from "@api/DataStore";
import { Button } from "@components/Button";
import { copyWithToast } from "@utils/discord";
import type { RenderModalProps } from "@vencord/discord-types";
import { closeModal, Menu, Modal, openModal, showToast, TextInput, UserStore, useState, useStateFromStores } from "@webpack/common";
import definePlugin from "@utils/types";

interface Snippet { id: string; title: string; language: string; category: string; tags: string; text: string; }
const modalKey = "hc-snippets";
let generation = 0;
const account = () => UserStore.getCurrentUser()?.id;
export function parse(text: string) {
    const match = /^\x60{3}([^\s\x60]*)\r?\n([\s\S]*?)\r?\n?\x60{3}$/.exec(text.trim());
    return { language: match?.[1] || "text", text: match?.[2] ?? text };
}
function blank(text: string): Snippet {
    return { id: crypto.randomUUID(), title: "", category: "General", tags: "", ...parse(text) };
}
function fail() {
    showToast({ text: "Could not access local snippets.", variant: "critical" });
}
function Panel({ owner, keyName, items, initial }: { owner: string; keyName: string; items: Snippet[]; initial?: Snippet; }) {
    const [draft, edit] = useState(initial);
    const [list, set] = useState(items);
    const [query, search] = useState("");
    const [busy, lock] = useState(false);
    const user = useStateFromStores([UserStore], account);
    if (user !== owner) return null;
    async function save(item: Snippet, remove = false) {
        if (busy || owner !== account()) return;
        lock(true);
        try {
            let next: Snippet[] = [];
            await DataStore.update<Snippet[]>(keyName, (entries = []) => {
                next = entries.filter(row => row.id !== item.id);
                if (!remove) next.unshift(item);
                return next;
            });
            set(next);
            edit(undefined);
        } catch { fail(); }
        finally { lock(false); }
    }
    const row = { display: "flex", gap: 6, margin: "8px 0" };
    return <div style={{ display: "grid", gap: 8, color: "var(--text-normal)" }}>
        {draft ? <>
            {(["title", "language", "category", "tags"] as const).map(field =>
                <TextInput key={field} label={field} value={draft[field]} maxLength={100} onChange={value => edit({ ...draft, [field]: value })} />)}
            <textarea rows={9} aria-label="Snippet text" value={draft.text} onChange={e => edit({ ...draft, text: e.currentTarget.value })}
                style={{ color: "inherit", background: "var(--background-secondary)", padding: 8, fontFamily: "monospace" }} />
            <div style={row}>
                <Button disabled={busy || !draft.text.trim() || !draft.title.trim()} onClick={() => save(draft)}>Save</Button>
                <Button variant="secondary" onClick={() => edit(undefined)}>Back</Button>
            </div>
        </> : <>
            <TextInput autoFocus aria-label="Search snippets" placeholder="Search by name, language, category, tag or text" value={query} onChange={search} />
            <Button onClick={() => edit(blank(""))}>New snippet</Button>
            {list.filter(item => Object.values(item).join(" ").toLowerCase().includes(query.toLowerCase())).map(item =>
                <article key={item.id}>
                    <strong>{item.title}</strong> · {item.category} · {item.language} · {item.tags}
                    <pre style={{ maxHeight: 150, overflow: "auto" }}>{item.text}</pre>
                    <div style={row}>
                        <Button size="small" onClick={() => copyWithToast(item.text)}>Copy</Button>
                        <Button size="small" variant="secondary" onClick={() => edit(item)}>Edit</Button>
                        <Button size="small" variant="dangerSecondary" disabled={busy} onClick={() => save(item, true)}>Delete</Button>
                    </div>
                </article>)}
        </>}
    </div>;
}
async function open(text?: string) {
    const owner = account();
    const token = generation;
    if (!owner) return;
    const keyName = "hc-snippets:" + owner;
    try {
        const items = await DataStore.get<Snippet[]>(keyName) ?? [];
        const initial = text ? blank(text) : undefined;
        if (token !== generation || owner !== account()) return;
        openModal((props: RenderModalProps) => <Modal {...props} title="Snippet vault" size="md">
            <Panel {...{ items, initial, owner, keyName }} />
        </Modal>, { modalKey });
    } catch { fail(); }
}

export default definePlugin({
    name: "SnippetVault",
    description: "Save code or text from a message, edit and organize snippets by language, category and tags, then copy them.",
    authors: [{ name: "Zarak", id: 0n }],
    tags: ["Utility", "Shortcuts"],
    contextMenus: {
        message(children, { message }) {
            if (message?.content) children.push(<Menu.MenuItem id="hc-snippet" label="Save as snippet" action={() => open(message.content)} />);
            children.push(<Menu.MenuItem id="hc-browse-snippets" label="Browse snippets" action={() => open()} />);
        }
    },
    toolboxActions: { "Browse snippets": () => open() },
    stop() { generation++; closeModal(modalKey); }
});
