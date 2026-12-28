// HexCord port of TestCord / src/testcordplugins/guildCopier/index.tsx
/*
 * Vencord, a Discord client mod
 * Copyright (c) 2024 Vendicated and contributors
 * SPDX-License-Identifier: GPL-3.0-or-later
 */
import definePlugin from "@utils/types";
import { Button } from "@components/Button";
import { ChannelStore, GuildRoleStore, GuildStore, Menu, Modal, PermissionStore, PermissionsBits, RestAPI, TextInput, UserStore, closeModal, openModal, useRef, useState } from "@webpack/common";

const key = "hc-copy-server";
let generation = 0;
export function plan(id: string) {
    const guild = GuildStore.getGuild(id);
    if (!guild || !guild.ownerId || guild.ownerId !== UserStore.getCurrentUser()?.id) return;
    const base = GuildRoleStore.getRolesSnapshot(id)?.[id];
    if (!base) return;
    const roles = [base, ...GuildRoleStore.getSortedRoles(id).filter(r => !r.managed && r.id !== id).sort((a,b) => a.position - b.position)];
    const indexes = new Map(roles.map((r,i) => [r.id, String(i)]));
    const visible = Object.values(ChannelStore.getMutableGuildChannelsForGuild(id)).filter(c =>
        PermissionStore.can(PermissionsBits.VIEW_CHANNEL,c));
    const channels = visible.filter(c => [0,2,4].includes(c.type))
        .sort((a,b) => Number(b.type === 4) - Number(a.type === 4) || a.position - b.position);
    if (!channels.length || channels.length > 50 || roles.length > 50) return;
    const ids = new Map(channels.map((c,i) => [c.id, String(i + 100)]));
    let skipped = 0;
    const body = {
        roles: roles.map((r,i) => ({ id: String(i), name: r.name, permissions: String(r.permissions),
            color: r.color, hoist: r.hoist, mentionable: r.mentionable })),
        channels: channels.map(c => ({
            id: ids.get(c.id), name: c.name, type: c.type, position: c.position,
            parent_id: c.parent_id ? ids.get(c.parent_id) : undefined, nsfw: c.isNSFW(),
            permission_overwrites: Object.values(c.permissionOverwrites ?? {}).flatMap(o => {
                if (o.type !== 0 || !indexes.has(o.id)) { skipped++; return []; }
                return [{ id: indexes.get(o.id), type: 0, allow: String(o.allow), deny: String(o.deny) }];
            })
        }))
    };
    return { body, skipped, omitted: visible.length - channels.length };
}
function Copy({ id, token }: { id: string; token: number; }) {
    const [snapshot] = useState(() => plan(id));
    const [name, rename] = useState((GuildStore.getGuild(id)?.name + " (Copy)").slice(0,100));
    const [busy, lock] = useState(false);
    const [status, report] = useState("");
    const [accepted, accept] = useState(false);
    const sent = useRef(false);
    if (!snapshot) return <p>Only the owner can copy a server. Load the server first. Supports 1–50 visible text, voice and category channels and up to 50 unmanaged roles.</p>;
    async function create() {
        if (!snapshot || generation !== token || sent.current || !accepted || name.trim().length < 2) return;
        if (JSON.stringify(plan(id)) !== JSON.stringify(snapshot)) return report("Server changed. Reopen to review.");
        sent.current = true;
        lock(true);
        try {
            const response = await RestAPI.post({ url: "/guilds", body: { name: name.trim(), ...snapshot.body } });
            report(response.body?.id ? "Created server · " + response.body.id : "Check the server list to confirm creation.");
        } catch { report("Could not confirm creation. Check your server list before retrying."); }
    }
    return <div style={{ display: "grid", gap: 8 }}>
        <TextInput label="New server name" maxLength={100} value={name} onChange={rename}/>
        <details><summary>{snapshot.body.channels.length} channels and categories</summary>
            {snapshot.body.channels.map(c => <p key={c.id}>{c.name} · {c.permission_overwrites.length} role overrides</p>)}
        </details>
        <details><summary>{snapshot.body.roles.length} roles including everyone</summary>
            {snapshot.body.roles.map(r => <p key={r.id}>{r.name} · {r.permissions}</p>)}
        </details>
        <p>Skipped {snapshot.omitted} unsupported channels and {snapshot.skipped} member or managed-role overrides.
            Members, integrations and messages stay in the original server.</p>
        <label><input type="checkbox" checked={accepted} onChange={e => accept(e.target.checked)}/>
            I will review all permissions in the new server before inviting anyone.</label>
        <Button disabled={!accepted || busy || name.trim().length < 2} onClick={create}>Create a new server</Button>
        <p role="status">{status}</p>
    </div>;
}
function menu(items: any[], { guild }: any) {
    if (!guild?.ownerId || guild.ownerId !== UserStore.getCurrentUser()?.id) return;
    items.push(<Menu.MenuItem id={key} label="Copy server structure…" action={() => {
        const token = ++generation;
        openModal(props => <Modal {...props} title="Review server copy"><Copy id={guild.id} token={token}/></Modal>, { modalKey: key });
    }}/>);
}
function close() { generation++; closeModal(key); }

export default definePlugin({
    name: "GuildCopier",
    description: "Preview and copy a server you own into a new server with supported channels, categories and roles.",
    authors: [{ name: "x2b and nnenaza", id: 0n }, { name: "HexCord", id: 0n }],
    tags: ["Servers"],
    contextMenus: { "guild-context": menu, "guild-header-popout": menu },
    flux: { LOGOUT: close },
    stop: close
});
