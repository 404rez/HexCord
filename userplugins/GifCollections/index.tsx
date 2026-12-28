// HexCord adaptation of OpenCord · src/mallcordplugins/gifCollections/index.tsx
/*
 * Vencord, a Discord client mod
 * Copyright (c) 2024 Vendicated and contributors
 * SPDX-License-Identifier: GPL-3.0-or-later
 */
import definePlugin, { OptionType } from "@utils/types";
import { definePluginSettings } from "@api/Settings";
import { Button } from "@components/Button";
import { closeModal, Menu, Modal, NavigationRouter, openModal, TextInput, UserStore, useState } from "@webpack/common";
import type { RenderModalProps } from "@vencord/discord-types";
interface Entry { group: string; filename: string; path: string; }
const key = "hc-gif-folders";
const settings = definePluginSettings({
    folders: { type: OptionType.CUSTOM, default: {} as Record<string, Entry[]> }
});
function Panel({ item, owner, ...props }: RenderModalProps & { item?: Entry; owner: string; }) {
    const { folders } = settings.use(["folders"]);
    const rows = folders[owner] ?? [];
    const [group, edit] = useState(item?.group ?? "");
    const labels = Array.from(new Set(rows.map(r => r.group))).sort();
    function update(next: Entry[]) {
        if (UserStore.getCurrentUser()?.id === owner) settings.store.folders = { ...settings.store.folders, [owner]: next };
    }
    return <Modal {...props} title="GIF collections" size="md">
        <TextInput value={group} maxLength={50} placeholder="Collection name" aria-label="Collection name" onChange={edit}/>
        {item && <Button disabled={!group.trim() || rows.length >= 500} onClick={() => {
            const folder = group.trim();
            update([{ ...item, group: folder }, ...rows.filter(r => r.group !== folder || r.path !== item.path || r.filename !== item.filename)]);
            closeModal(key);
        }}>Save to collection</Button>}
        <div>{labels.map(label => <Button key={label} onClick={() => edit(label)}>{label}</Button>)}</div>
        {rows.map((r,i) => group && r.group !== group ? null : <p key={i}>
            <Button onClick={() => { closeModal(key); if (owner === UserStore.getCurrentUser()?.id) NavigationRouter.transitionTo(r.path); }}>
                {r.group} · {r.filename}
            </Button>
            <Button onClick={() => update(rows.filter((_, n) => n !== i))}>Remove</Button>
        </p>)}
    </Modal>;
}
function open(item?: Entry) {
    const owner = UserStore.getCurrentUser()?.id;
    if (owner) openModal(props => <Panel {...props} owner={owner} item={item}/>, { modalKey: key });
}

export default definePlugin({
    name: "GifCollections",
    description: "Organize GIF attachments into named local collections and return to the original message.",
    authors: [{ name: "creations", id: 0n }, { name: "HexCord", id: 0n }],
    tags: ["Utility"],
    settings,
    contextMenus: { message(children, { message, channel }) {
        if (!message || !channel) return;
        const path = "/channels/" + (channel.guild_id || "@me") + "/" + channel.id + "/" + message.id;
        for (const file of message.attachments ?? []) {
            if (!file.filename?.toLowerCase().endsWith(".gif")) continue;
            children.push(<Menu.MenuItem id={key + file.id} label={"Collect " + file.filename}
                action={() => open({ path, group: "Favorites", filename: file.filename })}/>);
        }
    } },
    toolboxActions: { "GIF collections": () => open() },
    settingsAboutComponent: () => <Button onClick={() => open()}>Browse GIF collections</Button>,
    stop() { closeModal(key); }
});
