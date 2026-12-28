/*
 * TestCord adaptation for HexCord
 * Copyright (c) 2026 Vendicated and contributors
 * SPDX-License-Identifier: GPL-3.0-or-later
 */
import { ChannelStore, GuildRoleStore, EmojiStore, StickersStore, PermissionsBits, PermissionStore, GuildStore, Menu, Modal, openModal, closeModal, TextInput, useState } from "@webpack/common";
import definePlugin from "@utils/types";

const modalKey = "hc-server-inspector";
export function inspect(id: string) {
    const guild = GuildStore.getGuild(id);
    if (!guild) return {};
    return {
        Channels: Object.values(ChannelStore.getMutableGuildChannelsForGuild(id)).filter(c => PermissionStore.can(PermissionsBits.VIEW_CHANNEL, c)),
        Roles: GuildRoleStore.getSortedRoles(id),
        Emoji: EmojiStore.getGuildEmoji(id) ?? [],
        Stickers: StickersStore.getStickersByGuildId(id) ?? [],
        Capabilities: Array.from(guild.features, name => ({ name, id: "" }))
    };
}
function Inspector({ id }: { id: string; }) {
    const [query, search] = useState("");
    return <div style={{ color: "var(--text-normal)", overflowWrap: "anywhere", userSelect: "text" }}>
        <TextInput label="Search by name or ID" value={query} onChange={search} />
        {Object.entries(inspect(id)).map(([title, entries]) => {
            const matches = entries.filter(e => (e.name + " " + e.id).toLowerCase().includes(query.trim().toLowerCase()));
            return <details key={title} open={query.trim() ? !!matches.length : undefined}>
                <summary style={{ cursor: "pointer", paddingBlock: 8 }}>{title} · {matches.length} of {entries.length}</summary>
                {matches.map(e => <div key={e.id || e.name}>{e.name} <small>{e.id}</small></div>)}
            </details>;
        })}
    </div>;
}
function menu(children: any[], { guild }: any) {
    if (!guild) return;
    children.push(<Menu.MenuItem id={modalKey} label="Inspect server" action={() => openModal(props =>
        <Modal {...props} title={guild.name}><Inspector id={guild.id} /></Modal>, { modalKey })} />);
}

export default definePlugin({
    name: "ServerToolkit",
    description: "Inspect visible server channels, roles, emoji, stickers and capabilities in a searchable local panel.",
    authors: [{ name: "sirphantom89", id: 0n }, { name: "dsghwww_41599", id: 0n }],
    tags: ["Utility", "Servers"],
    contextMenus: { "guild-context": menu, "guild-header-popout": menu },
    stop() { closeModal(modalKey); }
});
