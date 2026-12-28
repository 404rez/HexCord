/*
 * TestCord adaptation for HexCord
 * Copyright (c) 2026 Vendicated and contributors
 * SPDX-License-Identifier: GPL-3.0-or-later
 */
import { Button } from "@components/Button";
import { ChannelStore, closeModal, GuildRoleStore, Menu, Modal, openModal, PermissionsBits, PermissionStore, TextInput, useState } from "@webpack/common";
import definePlugin from "@utils/types";

const key = "hc-role-overrides";
export function flags(value: bigint) {
    return Object.entries(PermissionsBits).filter(([, bit]) =>
        typeof bit === "bigint" && bit > 0n && (bit & value) === bit).map(([name]) => name).join(", ") || String(value);
}
export function overrides(guild: string, role: string) {
    const channels = Object.values(ChannelStore.getMutableGuildChannelsForGuild(guild))
        .filter(c => PermissionStore.can(PermissionsBits.VIEW_CHANNEL, c));
    const visible = new Map(channels.map(c => [c.id, c]));
    return channels.flatMap(c => {
        const rule = c.permissionOverwrites?.[role];
        if (!rule) return [];
        const parent = visible.get(c.parent_id);
        const inherited = parent?.permissionOverwrites?.[role];
        const same = inherited && inherited.allow === rule.allow && inherited.deny === rule.deny;
        return [{ id: c.id, label: (parent ? parent.name + " / " : "") + c.name, same, allow: flags(rule.allow), deny: flags(rule.deny) }];
    });
}
function Inspector({ guild }: { guild: string; }) {
    const [query, search] = useState("");
    const [selected, select] = useState("");
    const roles = GuildRoleStore.getSortedRoles(guild);
    const role = roles.find(r => r.id === selected);
    const rows = role ? overrides(guild, selected) : [];
    return <div style={{ display: "grid", gap: 8, color: "var(--text-normal)", overflowWrap: "anywhere" }}>
        {role ? <div>
            <Button onClick={() => select("")}>Choose another role</Button>
            <p>{role.name} · {rows.length} visible overrides</p>
            {rows.map(r => <details key={r.id} style={{ marginBlock: 8 }}>
                <summary style={{ cursor: "pointer" }}>{r.label} · {r.same ? "Matches category" : "Explicit"}</summary>
                <p>Allow · {r.allow}</p><p>Deny · {r.deny}</p>
            </details>)}
        </div> : <div>
            <TextInput label="Search roles" value={query} onChange={search} />
            {roles.filter(r => (r.name + " " + r.id).toLowerCase().includes(query.toLowerCase()))
                .map(r => <Button key={r.id} variant="secondary" onClick={() => select(r.id)}>{r.name}</Button>)}
        </div>}
    </div>;
}
function menu(items: any[], { guild }: any) {
    if (guild) items.push(<Menu.MenuItem id={key} label="Inspect role overrides" action={() =>
        openModal(props => <Modal {...props} title="Role overrides"><Inspector guild={guild.id} /></Modal>, { modalKey: key })} />);
}

export default definePlugin({
    name: "RolesNahuy",
    description: "Choose a role to inspect allow and deny overrides across visible channels and their categories.",
    authors: [{ name: "dsghwww_41599", id: 0n }],
    tags: ["Utility", "Servers"],
    contextMenus: { "guild-context": menu, "guild-header-popout": menu },
    stop() { closeModal(key); }
});
