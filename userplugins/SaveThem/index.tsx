// HexCord port of nightcord / src/nightcordplugins/SaveThem/index.tsx
/*
 * Nightcord, a Discord client mod
 * Copyright (c) 2026 Vendicated and contributors
 * SPDX-License-Identifier: GPL-3.0-or-later
 */
import definePlugin, { OptionType } from "@utils/types";
import { definePluginSettings } from "@api/Settings";
import { Button } from "@components/Button";
import { openUserProfile } from "@utils/discord";
import { Menu, Modal, TextInput, UserProfileStore, UserStore, closeModal, openModal, useState, useStateFromStores } from "@webpack/common";

interface Snapshot { id: string; name: string; bio: string; note: string; time: number; }
const key = "hc-save-contact";
const settings = definePluginSettings({
    saved: { type: OptionType.CUSTOM, default: {} as Record<string, Snapshot[]> }
});
export function save(id: string, note: string) {
    const me = UserStore.getCurrentUser()?.id;
    const user = UserStore.getUser(id);
    if (!me || !user || me === id) return;
    const row = { id, name: user.username, bio: UserProfileStore.getUserProfile(id)?.bio ?? "", note: note.slice(0, 250), time: Date.now() };
    settings.store.saved = { ...settings.store.saved, [me]: [row, ...(settings.store.saved[me] ?? []).filter(r => r.id !== id)] };
}
function Panel() {
    const me = useStateFromStores([UserStore], () => UserStore.getCurrentUser()?.id);
    const { saved } = settings.use(["saved"]);
    const [query, search] = useState("");
    const list = saved[me] ?? [];
    return <div>
        <TextInput label="Search saved contacts" value={query} onChange={search}/>
        {list.filter(row => [row.name, row.note, row.id].join(" ").toLowerCase().includes(query.toLowerCase())).map(row =>
            <details key={row.id}><summary>{row.name} · {row.note}</summary>
                <p>{new Date(row.time).toLocaleString()} · {row.id}</p>
                <p style={{ whiteSpace: "pre-wrap" }}>{row.bio || "No cached bio"}</p>
                <Button onClick={() => openUserProfile(row.id)}>Open profile</Button>
                <Button variant="secondary" onClick={() => {
                    settings.store.saved = { ...settings.store.saved, [me]: list.filter(x => x.id !== row.id) };
                }}>Forget</Button>
            </details>)}
    </div>;
}
function Note({ id, me }: { id: string; me: string; }) {
    const [note, edit] = useState(settings.store.saved[me]?.find(s => s.id === id)?.note ?? "");
    return <div>
        <TextInput label="Why save this contact?" value={note} onChange={edit} maxLength={250}/>
        <p>Replaces any earlier copy in your settings. Includes the cached bio if available.</p>
        <Button onClick={() => { if (me === UserStore.getCurrentUser()?.id) save(id, note); closeModal(key); }}>Save contact</Button>
    </div>;
}

export default definePlugin({
    name: "SaveThem",
    description: "Save a reason and a local snapshot of a contact's cached profile from the user menu. Browse or remove saved contacts in settings.",
    authors: [{ name: "irritably", id: 0n }, { name: "HexCord", id: 0n }],
    tags: ["Friends"],
    settings, settingsAboutComponent: Panel,
    contextMenus: { "user-context"(items, { user }) {
        const me = UserStore.getCurrentUser()?.id;
        if (me && user && user.id !== me) items.push(<Menu.MenuItem id={key} label="Save contact…" action={() =>
            openModal(props => <Modal {...props} title={user.username}><Note me={me} id={user.id}/></Modal>, { modalKey: key })}/>);
    } },
    stop() { closeModal(key); }
});
