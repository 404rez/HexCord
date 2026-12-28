/*
 * Vencord, a Discord client mod
 * Copyright (c) 2026 Vendicated and contributors
 * SPDX-License-Identifier: GPL-3.0-or-later
 */
// Adapted from TestCord UserNotes by x2b and HexCord ChannelNotes (Endcord, rootpoi).
import { NavContextMenuPatchCallback } from "@api/ContextMenu";
import * as DataStore from "@api/DataStore";
import { Button } from "@components/Button";
import definePlugin from "@utils/types";
import type { RenderModalProps } from "@vencord/discord-types";
import { openUserProfile } from "@utils/discord";
import { closeModal, Menu, Modal, openModal, showToast, TextInput, UserStore, useState, useStateFromStores } from "@webpack/common";

type Notes = Record<string, { text: string; updatedAt: number; }>;
const modalKey = "hc-user-notes";
const maxLength = 12000;
let sequence = 0;

export function revise(notes: Notes = {}, id: string, value: string): Notes {
    const text = value.trim().slice(0, maxLength);
    const next = { ...notes };
    if (text) next[id] = { text, updatedAt: Date.now() };
    else delete next[id];
    return next;
}

function title(id: string) {
    const user = UserStore.getUser(id);
    return user ? (user.globalName || user.username) + " · " + id : "User " + id;
}

function Notebook({ props, notes, account, userId, storageKey }: {
    props: RenderModalProps; notes: Notes; account: string; userId?: string; storageKey: string;
}) {
    const [id, select] = useState(userId);
    const [text, edit] = useState(notes[userId ?? ""]?.text ?? "");
    const [query, search] = useState("");
    const [busy, setBusy] = useState(false);
    const user = useStateFromStores([UserStore], () => UserStore.getCurrentUser()?.id);
    if (user !== account) return null;
    async function save(value: string) {
        if (!id || busy || UserStore.getCurrentUser()?.id !== account) return;
        setBusy(true);
        try {
            await DataStore.update<Notes>(storageKey, old => revise(old, id, value));
            props.onClose();
        } catch {
            setBusy(false);
            showToast({ text: "Could not save your note on this device.", variant: "critical" });
        }
    }
    const results = Object.entries(notes).filter(([key, note]) =>
        (title(key) + " " + note.text).toLocaleLowerCase().includes(query.trim().toLocaleLowerCase())
    ).sort((a, b) => b[1].updatedAt - a[1].updatedAt);
    return <Modal {...props} title={id ? title(id) : "User notes"} size="md">
        {id ? <>
            <textarea autoFocus maxLength={maxLength} value={text} aria-label="Local user note"
                style={{ width: "100%", minHeight: 160, padding: 12, color: "var(--text-normal)", background: "var(--background-secondary)" }}
                onChange={event => edit(event.currentTarget.value)}
                onKeyDown={event => { if (event.key === "Enter" && (event.ctrlKey || event.metaKey) && text.trim()) void save(text); }} />
            <p style={{ color: "var(--text-muted)" }}>Stored locally · {text.length} / {maxLength} · Ctrl+Enter to save</p>
            <div style={{ display: "flex", gap: 8, marginTop: 12 }}>
                <Button disabled={busy || !text.trim()} onClick={() => save(text)}>Save</Button>
                {notes[id] && <Button disabled={busy} onClick={() => save("")}>Delete note</Button>}
            </div>
        </> : <>
            <TextInput autoFocus value={query} onChange={search} placeholder="Search users and notes" aria-label="Search notes" />
            {!results.length && <p role="status" style={{ color: "var(--text-muted)" }}>No matching notes. Right-click a user to add one.</p>}
            {results.map(([key, note]) => <article key={key} style={{ padding: "12px 0", color: "var(--text-normal)" }}>
                <strong>{title(key)}</strong> · {new Date(note.updatedAt).toLocaleDateString()}
                <p style={{ whiteSpace: "pre-wrap", overflowWrap: "anywhere", margin: "8px 0" }}>{note.text}</p>
                <div style={{ display: "flex", gap: 8 }}>
                    <Button size="small" onClick={() => { select(key); edit(note.text); }}>Edit</Button>
                    {UserStore.getUser(key) && <Button size="small" onClick={() => { void openUserProfile(key); props.onClose(); }}>View profile</Button>}
                </div>
            </article>)}
        </>}
    </Modal>;
}

async function open(userId?: string) {
    const account = UserStore.getCurrentUser()?.id;
    if (!account) return;
    const ticket = ++sequence;
    const storageKey = "hc-user-notes:" + account;
    try {
        const notes = await DataStore.get<Notes>(storageKey) ?? {};
        if (ticket !== sequence || account !== UserStore.getCurrentUser()?.id) return;
        openModal(props => <Notebook {...{ props, notes, account, userId, storageKey }} />, { modalKey });
    } catch {
        if (ticket === sequence) showToast({ text: "Could not load notes from this device.", variant: "critical" });
    }
}

const menu: NavContextMenuPatchCallback = (children, { user }) => {
    const id = user?.id;
    if (!id) return;
    children.push(
        <Menu.MenuItem id="hc-person-note-edit" label="Add or edit user note" action={() => open(id)} />,
        <Menu.MenuItem id="hc-person-note-list" label="Search user notes" action={() => open()} />
    );
};

export default definePlugin({
    name: "UserNotes",
    description: "Write local notes for users. Right-click a user to edit or search.",
    tags: ["Utility", "Friends"],
    authors: [{ name: "x2b (TestCord)", id: 0n }],
    contextMenus: { "user-context": menu },
    toolboxActions: { "Search user notes": () => open() },
    stop() { sequence++; closeModal(modalKey); }
});
