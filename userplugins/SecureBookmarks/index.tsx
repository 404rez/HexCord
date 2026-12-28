/*
 * nightcord adaptation for HexCord
 * Copyright (c) 2026 Vendicated and contributors
 * SPDX-License-Identifier: GPL-3.0-or-later
 */
import * as DataStore from "@api/DataStore";
import { Button } from "@components/Button";
import { ChannelStore, closeModal, Menu, Modal, NavigationRouter, openModal, showToast, TextInput, UserStore, useRef, useState, useStateFromStores } from "@webpack/common";
import definePlugin from "@utils/types";

interface Bookmark { id: string; path: string; text: string; }
interface Envelope { salt: Uint8Array; iv: Uint8Array; data: ArrayBuffer; }
const key = "hc-secure-bookmarks";
let generation = 0;
const encode = (text: string) => new TextEncoder().encode(text);
async function derive(secret: string, salt: Uint8Array) {
    const password = await crypto.subtle.importKey("raw", encode(secret), "PBKDF2", false, ["deriveKey"]);
    return crypto.subtle.deriveKey({ name: "PBKDF2", hash: "SHA-256", salt: new Uint8Array(salt), iterations: 600000 },
        password, { name: "AES-GCM", length: 256 }, false, ["encrypt", "decrypt"]);
}
export async function seal(secret: string, owner: string, rows: Bookmark[]) {
    const salt = crypto.getRandomValues(new Uint8Array(16));
    const iv = crypto.getRandomValues(new Uint8Array(12));
    const data = await crypto.subtle.encrypt({ name: "AES-GCM", iv, additionalData: encode(owner) },
        await derive(secret, salt), encode(JSON.stringify(rows)));
    return { salt, iv, data };
}
export async function unlock(secret: string, owner: string, box: Envelope): Promise<Bookmark[]> {
    const data = await crypto.subtle.decrypt({ name: "AES-GCM", iv: new Uint8Array(box.iv), additionalData: encode(owner) },
        await derive(secret, box.salt), box.data);
    return JSON.parse(new TextDecoder().decode(data));
}
function open(item?: Bookmark) {
    const token = ++generation;
    const owner = UserStore.getCurrentUser()?.id;
    if (!owner) return;
    function Panel() {
        const [secret, type] = useState("");
        const [query, search] = useState("");
        const [rows, update] = useState<Bookmark[]>();
        const [busy, lock] = useState(false);
        const running = useRef(false);
        const current = useStateFromStores([UserStore], () => UserStore.getCurrentUser()?.id);
        if (!owner || current !== owner) return null;
        async function apply(remove?: string) {
            if (running.current || token !== generation || !owner) return;
            running.current = true;
            lock(true);
            try {
                const storage = key + ":" + owner;
                const box = await DataStore.get<Envelope>(storage);
                if (!box && !item) return showToast({ text: "Save a message first." });
                let next = box ? await unlock(secret, owner, box) : [];
                if (remove || item) {
                    next = next.filter(r => r.id !== (remove || item?.id));
                    if (!remove && item) next.unshift(item);
                    if (next.length > 200) return showToast({ text: "Remove a bookmark first (200 maximum)." });
                    const encrypted = await seal(secret, owner, next);
                    if (token !== generation || owner !== UserStore.getCurrentUser()?.id) return;
                    if (next.length) await DataStore.set(storage, encrypted);
                    else await DataStore.del(storage);
                }
                update(next);
            } catch { showToast({ text: "Unable to unlock or save. Check the passphrase and local storage.", variant: "critical" }); }
            finally { running.current = false; lock(false); }
        }
        return <div style={{ color: "var(--text-normal)", display: "grid", gap: 8, overflowWrap: "anywhere" }}>
            {!rows ? <div>
                <p>The first save sets the passphrase for this account. A lost passphrase cannot be recovered. Closing locks this view.</p>
                <input type="password" autoComplete="off" disabled={busy} aria-label="Bookmark passphrase" placeholder="12+ characters" value={secret} onChange={e => type(e.target.value)} />
                <Button disabled={busy || secret.length < 12} onClick={() => apply()}>{item ? "Unlock and save" : "Unlock"}</Button>
            </div> : <div>
                <TextInput label="Search decrypted bookmarks" value={query} onChange={search} />
                {rows.filter(r => r.text.toLowerCase().includes(query.toLowerCase())).map(r => <div key={r.id}>
                    <p>{r.text}</p>
                    <Button size="small" onClick={() => { closeModal(key); NavigationRouter.transitionTo(r.path); }}>Jump</Button>
                    <Button disabled={busy} size="small" variant="secondary" onClick={() => apply(r.id)}>Remove</Button>
                </div>)}
            </div>}
        </div>;
    }
    openModal(props => <Modal {...props} title="Secure bookmarks"><Panel /></Modal>, { modalKey: key,
        onCloseCallback: () => { if (token === generation) generation++; } });
}

export default definePlugin({
    name: "SecureBookmarks",
    description: "Save bookmarks encrypted with a passphrase. Unlock locally to search, jump or remove entries.",
    authors: [{ name: "irritably", id: 0n }],
    tags: ["Utility", "Servers"],
    contextMenus: { message(items, { message }) {
        if (!message?.id) return;
        items.push(<Menu.MenuItem id={key} label="Save encrypted bookmark" action={() => open({
            id: message.id, text: message.author.username + " · " + (message.content || "[Media]"),
            path: "/channels/" + (ChannelStore.getChannel(message.channel_id)?.guild_id || "@me") + "/" + message.channel_id + "/" + message.id
        })} />);
    } },
    toolboxActions: { "Unlock bookmarks": () => open() },
    settingsAboutComponent: () => <Button onClick={() => open()}>Unlock bookmarks</Button>,
    stop() { generation++; closeModal(key); }
});
