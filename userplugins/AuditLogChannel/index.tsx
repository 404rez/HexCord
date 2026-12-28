/*
 * Kernixcord adaptation for HexCord
 * Copyright (c) 2024 Vendicated and contributors
 * SPDX-License-Identifier: GPL-3.0-or-later
 */
import { Button } from "@components/Button";
import { closeModal, GuildStore, Menu, Modal, openModal, PermissionsBits, PermissionStore, RestAPI, TextInput, UserStore, useEffect, useState, useStateFromStores } from "@webpack/common";
import definePlugin from "@utils/types";

interface Entry { id: string; action_type: number; user_id: string; target_id: string; reason?: string; }
const key = "hc-audit-log";
export function allowed(id: string) {
    const guild = GuildStore.getGuild(id);
    return !!guild && PermissionStore.can(PermissionsBits.VIEW_AUDIT_LOG, guild);
}
const actions: Record<number, string> = {
    1: "Server updated", 10: "Channel created", 11: "Channel updated", 12: "Channel deleted",
    20: "Kick", 21: "Prune", 22: "Ban", 23: "Unban", 24: "Member updated", 25: "Member roles changed",
    30: "Role created", 31: "Role updated", 32: "Role deleted", 72: "Message deleted", 73: "Bulk deletion"
};
export function describe(row: Entry) {
    return [new Date(Number(BigInt(row.id) >> 22n) + 1420070400000).toLocaleString(), actions[row.action_type] || "Action " + row.action_type,
        UserStore.getUser(row.user_id)?.username, row.user_id, row.target_id, row.reason].filter(Boolean).join(" · ");
}
function Log({ id, owner }: { id: string; owner: string; }) {
    const [rows, set] = useState<Entry[]>([]);
    const [query, search] = useState("");
    const [before, page] = useState("");
    const [status, report] = useState("Loading…");
    const visible = useStateFromStores([PermissionStore, UserStore, GuildStore], () => allowed(id) && UserStore.getCurrentUser()?.id === owner);
    useEffect(() => {
        if (!visible) return;
        let active = true;
        report("Loading…");
        RestAPI.get({ url: "/guilds/" + id + "/audit-logs", query: { limit: 50, before: before || undefined } }).then(({ body }) => {
            if (!active) return;
            const next: Entry[] = body.audit_log_entries;
            set(prev => [...prev, ...next]);
            report(next.length < 50 ? "End of log" : "");
        }).catch(() => { if (active) report("Cannot load this page. Reopen to retry."); });
        return () => { active = false; };
    }, [before, visible]);
    if (!visible) return null;
    return <div style={{ color: "var(--text-normal)", overflowWrap: "anywhere" }}>
        <TextInput label="Search loaded entries" value={query} onChange={search} />
        {rows.map(row => ({ id: row.id, line: describe(row) })).filter(r => r.line.toLowerCase().includes(query.toLowerCase()))
            .map(r => <p key={r.id} style={{ marginBlock: 10 }}>{r.line}</p>)}
        {status || <Button onClick={() => page(rows.at(-1)!.id)}>Load older entries</Button>}
    </div>;
}
function menu(items: any[], { guild }: any) {
    if (!guild || !allowed(guild.id)) return;
    items.push(<Menu.MenuItem id={key} label="Browse audit log" action={() =>
        openModal(props => <Modal {...props} title={guild.name + " · Audit log"}><Log id={guild.id} owner={UserStore.getCurrentUser().id} /></Modal>, { modalKey: key })} />);
}

export default definePlugin({
    name: "AuditLogChannel",
    description: "Open a searchable audit log with older entries directly from a server menu.",
    authors: [{ name: "feelslove", id: 0n }],
    tags: ["Utility", "Servers"],
    contextMenus: { "guild-context": menu, "guild-header-popout": menu },
    stop() { closeModal(key); }
});
