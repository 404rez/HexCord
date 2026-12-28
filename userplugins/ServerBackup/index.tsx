/*
 * TestCord adaptation for HexCord
 * Copyright (c) 2024 Vendicated and contributors
 * SPDX-License-Identifier: GPL-3.0-or-later
 */
import { ChannelStore, GuildRoleStore, GuildStore, Menu, PermissionsBits, PermissionStore, showToast } from "@webpack/common";
import definePlugin from "@utils/types";

export function backup(id: string) {
    const guild = GuildStore.getGuild(id);
    if (!guild || !PermissionStore.can(PermissionsBits.MANAGE_GUILD, guild)) return;
    const channels = Object.values(ChannelStore.getMutableGuildChannelsForGuild(id)).filter(c => PermissionStore.can(PermissionsBits.VIEW_CHANNEL, c))
        .map(c => ({ id: c.id, name: c.name, type: c.type, position: c.position, parent_id: c.parent_id, nsfw: c.isNSFW(),
            permission_overwrites: Object.values(c.permissionOverwrites ?? {}).map(o => ({ id: o.id, type: o.type, allow: String(o.allow), deny: String(o.deny) })) }));
    const roles = GuildRoleStore.getSortedRoles(id).map(r => ({
        id: r.id, name: r.name, position: r.position, permissions: String(r.permissions), color: r.color, hoist: r.hoist, mentionable: r.mentionable, managed: r.managed
    }));
    return { format: 1, id, name: guild.name, channels, roles };
}
function menu(items: any[], { guild }: any) {
    if (!guild || !PermissionStore.can(PermissionsBits.MANAGE_GUILD, guild)) return;
    items.push(<Menu.MenuItem id="hc-server-backup" label="Export structure and permissions (JSON)" action={() => {
        const snapshot = backup(guild.id);
        if (!snapshot) return showToast({ text: "Manage Server permission required." });
        const link = document.createElement("a");
        link.href = URL.createObjectURL(new Blob([JSON.stringify(snapshot, null, 2)], { type: "application/json" }));
        link.download = "structure-" + guild.id + ".json";
        try { link.click(); } finally { setTimeout(() => URL.revokeObjectURL(link.href), 1000); }
    }} />);
}

export default definePlugin({
    name: "ServerBackup",
    description: "Export visible server structure, roles and permission overrides to a JSON backup.",
    authors: [{ name: "Bash", id: 0n }, { name: "x2b", id: 0n }],
    tags: ["Utility", "Servers"],
    contextMenus: { "guild-context": menu, "guild-header-popout": menu }
});
