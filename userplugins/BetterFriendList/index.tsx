/*
 * Vencord, a Discord client mod
 * Copyright (c) 2026 Vendicated and contributors
 * SPDX-License-Identifier: GPL-3.0-or-later
 */
// HexCord adaptation of TestCord · src/testcordplugins/BetterFriendList/index.tsx
import definePlugin, { OptionType } from "@utils/types";
import { definePluginSettings } from "@api/Settings";
import { Button } from "@components/Button";
import { openUserProfile } from "@utils/discord";
import type { RenderModalProps } from "@vencord/discord-types";
import { closeModal, Menu, Modal, openModal, PresenceStore, RelationshipStore, TextInput, UserStore, useState, useStateFromStores } from "@webpack/common";

type Bucket = "Favorite" | "Hidden";
const settings = definePluginSettings({
    groups: { type: OptionType.CUSTOM, default: {} as Record<string, Record<string, Bucket>> },
    sort: { type: OptionType.SELECT, description: "Order within groups", options: [
        { label: "Name", value: "name", default: true }, { label: "Online first", value: "status" },
        { label: "Newest friendship", value: "date" }
    ] }
});
const key = "hc-friend-list";
export function classify(owner: string, id: string, group: Bucket) {
    if (owner !== UserStore.getCurrentUser()?.id || !RelationshipStore.isFriend(id)) return;
    const map = { ...settings.store.groups[owner] };
    if (map[id] === group) delete map[id];
    else map[id] = group;
    settings.store.groups = { ...settings.store.groups, [owner]: map };
}
export function list(owner: string, query: string, hidden: boolean) {
    const groups = settings.store.groups[owner] ?? {};
    const order = settings.store.sort;
    return RelationshipStore.getFriendIDs().map(id => ({
        id, name: UserStore.getUser(id)?.username || id, status: PresenceStore.getStatus(id),
        since: Date.parse(RelationshipStore.getSince(id)) || 0, group: groups[id]
    })).filter(r => (r.group === "Hidden") === hidden && r.name.toLowerCase().includes(query.trim().toLowerCase()))
        .sort((a,b) => Number(b.group === "Favorite") - Number(a.group === "Favorite") ||
            (order === "date" ? b.since - a.since : order === "status" ? Number(a.status === "offline") - Number(b.status === "offline") : 0)
            || a.name.localeCompare(b.name));
}
function Directory(props: RenderModalProps) {
    const owner = useStateFromStores([UserStore], () => UserStore.getCurrentUser()?.id);
    const [query, search] = useState("");
    const [hidden, toggle] = useState(false);
    settings.use(["groups", "sort"]);
    if (!owner) return null;
    const rows = list(owner, query, hidden);
    return <Modal {...props} title="Friend directory" size="md">
        <TextInput autoFocus value={query} onChange={search} aria-label="Search friends" placeholder="Search friends"/>
        <Button onClick={() => toggle(!hidden)}>{hidden ? "Show friends" : "Show hidden"}</Button>
        {!rows.length && <p role="status">No matching friends</p>}
        {rows.map(r => <div key={r.id} style={{ display: "flex", flexWrap: "wrap", marginBlock: 8, gap: 6 }}>
            <Button onClick={() => { props.onClose(); void openUserProfile(r.id); }}>{r.name} · {r.status}</Button>
            {(["Favorite", "Hidden"] as const).map(g => <Button key={g} variant="secondary" aria-pressed={r.group === g}
                onClick={() => classify(owner, r.id, g)}>{r.group === g ? "Remove " + g : g}</Button>)}
        </div>)}
    </Modal>;
}
function open() { openModal(props => <Directory {...props}/>, { modalKey: key }); }

export default definePlugin({
    name: "BetterFriendList",
    description: "Organize friends into favorites and hidden entries with a searchable, sortable local directory.",
    authors: [{ name: "DevilBro and Ven", id: 0n }, { name: "HexCord", id: 0n }],
    tags: ["Friends", "Utility"],
    settings,
    toolboxActions: { "Friend directory": open },
    settingsAboutComponent: () => <Button onClick={open}>Friend directory</Button>,
    contextMenus: {
        "user-context"(children, { user }) {
            const owner = UserStore.getCurrentUser()?.id;
            if (!user || !owner || !RelationshipStore.isFriend(user.id)) return;
            children.push(<Menu.MenuItem id="hc-directory" label="Friend directory">
                <Menu.MenuItem id="hc-directory-open" label="Browse friends" action={open}/>
                {(["Favorite", "Hidden"] as const).map(g => <Menu.MenuItem id={"hc-dir-" + g} key={g}
                    label={settings.store.groups[owner]?.[user.id] === g ? "Remove " + g : g}
                    action={() => classify(owner, user.id, g)}/>)}
            </Menu.MenuItem>);
        }
    },
    stop() { closeModal(key); }
});
