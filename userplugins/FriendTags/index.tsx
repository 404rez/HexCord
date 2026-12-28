/*
 * Vencord, a Discord client mod
 * Copyright (c) 2024 Vendicated and contributors
 * SPDX-License-Identifier: GPL-3.0-or-later
 */
// HexCord adaptation of Equicord · src/equicordplugins/friendTags/index.tsx
import definePlugin, { OptionType } from "@utils/types";
import { definePluginSettings } from "@api/Settings";
import { Button } from "@components/Button";
import { openPrivateChannel } from "@utils/discord";
import type { RenderModalProps } from "@vencord/discord-types";
import { closeModal, Menu, Modal, openModal, TextInput, UserStore, useState, useStateFromStores } from "@webpack/common";

const settings = definePluginSettings({
    tags: { type: OptionType.STRING, description: "Comma-separated group names", default: "Games, Projects, Friends" },
    members: { type: OptionType.CUSTOM, default: {} as Record<string, Record<string, string[]>> }
});
const key = "hc-tagged-users";
function tags() {
    return [...new Set(settings.store.tags.split(",", 60).map(t => t.trim()).filter(Boolean))];
}
export function toggle(owner: string, id: string, tag: string) {
    if (UserStore.getCurrentUser()?.id !== owner) return;
    const members = { ...settings.store.members[owner] };
    const prior = members[id] ?? [];
    const next = prior.includes(tag) ? prior.filter(t => t !== tag) : [...prior, tag];
    if (next.length) members[id] = next;
    else delete members[id];
    settings.store.members = { ...settings.store.members, [owner]: members };
}
export function search(owner: string, input: string) {
    const [query, ...filters] = input.toLowerCase().split("&").map(s => s.trim());
    return Object.entries(settings.store.members[owner] ?? {}).filter(([id, names]) =>
        (UserStore.getUser(id)?.username || id).toLowerCase().includes(query) &&
        filters.every(f => names.some(tag => tag.toLowerCase().includes(f))));
}
function Results(props: RenderModalProps) {
    const owner = useStateFromStores([UserStore], () => UserStore.getCurrentUser()?.id);
    const [value, set] = useState("");
    if (!owner) return null;
    const rows = search(owner, value);
    return <Modal {...props} title="Tagged contacts" size="md">
        <TextInput autoFocus aria-label="Find tagged contacts" placeholder="Name or &tag" value={value} onChange={set}/>
        <p role="status">{rows.length} contacts</p>
        {rows.map(([id,names]) => <div key={id} style={{ marginBlock: 8 }}><Button onClick={() => {
            if (owner === UserStore.getCurrentUser()?.id) openPrivateChannel(id);
            props.onClose();
        }}>{UserStore.getUser(id)?.username ?? id} · {names.join(", ")}</Button></div>)}
    </Modal>;
}
function open() { openModal(props => <Results {...props}/>, { modalKey: key }); }

export default definePlugin({
    name: "FriendTags",
    description: "Assign custom groups from user menus and find tagged friends or DM contacts by name and &tag.",
    authors: [{ name: "Samwich", id: 0n }, { name: "HexCord", id: 0n }],
    tags: ["Friends", "Utility"],
    settings,
    settingsAboutComponent: () => <Button onClick={open}>Find tagged contacts</Button>,
    toolboxActions: { "Find tagged contacts": open },
    contextMenus: {
        "user-context"(children, { user }) {
            const owner = UserStore.getCurrentUser()?.id;
            if (!owner || !user?.id || user.id === owner) return;
            const assigned = settings.store.members[owner]?.[user.id] ?? [];
            children.push(<Menu.MenuItem id="hc-contact-tags" label="Contact tags">
                <Menu.MenuItem id="hc-find-tags" label="Find tagged contacts" action={open}/>
                {[...new Set([...tags(), ...assigned])].map((tag, i) => <Menu.MenuCheckboxItem key={tag}
                    id={"hc-contact-" + i} label={tag} checked={assigned.includes(tag)} action={() => toggle(owner,user.id,tag)}/>)}
            </Menu.MenuItem>);
        }
    },
    stop() { closeModal(key); }
});
