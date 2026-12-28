/*
 * Vencord, a Discord client mod
 * Copyright (c) 2026 Vendicated and contributors
 * SPDX-License-Identifier: GPL-3.0-or-later
 */
// HexCord adaptation of TestCord · src/testcordplugins/serverDiff/index.tsx
import definePlugin from "@utils/types";
import * as DataStore from "@api/DataStore";
import { Button } from "@components/Button";
import type { RenderModalProps } from "@vencord/discord-types";
import { ChannelStore, closeModal, GuildRoleStore, Menu, Modal, openModal, PermissionsBits, PermissionStore, showToast, TextInput, UserStore, useState, useStateFromStores } from "@webpack/common";

type Snapshot = { time: number; items: Record<string, string>; };
const modalKey = "hc-server-diff";
let revision = 0;
const account = () => UserStore.getCurrentUser()?.id;
export function capture(id: string): Snapshot {
    const items: Record<string, string> = {};
    for (const channel of Object.values(ChannelStore.getMutableGuildChannelsForGuild(id))) {
        if (!PermissionStore.can(PermissionsBits.VIEW_CHANNEL, channel)) continue;
        items["Channel " + channel.id] = "#" + channel.name + " · position " + channel.position + " · parent " + (channel.parent_id ?? "none");
    }
    for (const role of GuildRoleStore.getSortedRoles(id))
        items["Role " + role.id] = role.name + " · position " + role.position + " · permissions " + String(role.permissions);
    return { time: Date.now(), items };
}
export function diff(before: Snapshot | undefined, after: Snapshot) {
    const old = before?.items ?? {};
    return Array.from(new Set([...Object.keys(old), ...Object.keys(after.items)])).sort().flatMap(key => {
        const a = old[key], b = after.items[key];
        if (a === b) return [];
        if (a === undefined) return ["Added " + key + " · " + b];
        if (b === undefined) return ["Missing " + key + " · " + a];
        return ["Changed " + key + " · " + a + " → " + b];
    });
}
function Report({ props, owner, id, baseline, storage }: {
    props: RenderModalProps; owner: string; id: string; baseline?: Snapshot; storage: string;
}) {
    const me = useStateFromStores([UserStore], account);
    const [now, refresh] = useState(() => capture(id));
    const [query, search] = useState("");
    const [busy, lock] = useState(false);
    if (me !== owner) return null;
    const rows = diff(baseline, now).filter(s => s.toLowerCase().includes(query.toLowerCase()));
    async function save(remove: boolean) {
        if (busy || owner !== account()) return;
        lock(true);
        try {
            if (remove) await DataStore.del(storage);
            else await DataStore.set(storage, now);
            props.onClose();
        } catch { lock(false); showToast({ text: "Could not update snapshot.", variant: "critical" }); }
    }
    return <Modal {...props} size="lg" title="Server changes">
        <p style={{ color: "var(--text-default)" }}>{baseline ? "Compared with " + new Date(baseline.time).toLocaleString() : "First snapshot"} · Cached data only. Missing items may reflect access changes.</p>
        <div style={{ display: "flex", gap: 6, marginBlock: 12, flexWrap: "wrap" }}>
            <Button disabled={busy} onClick={() => refresh(capture(id))}>Refresh</Button>
            <Button disabled={busy} onClick={() => save(false)}>{baseline ? "Replace snapshot" : "Save snapshot"}</Button>
            {baseline && <Button disabled={busy} onClick={() => save(true)}>Delete snapshot</Button>}
        </div>
        <TextInput value={query} onChange={search} aria-label="Filter changes" placeholder="Filter changes"/>
        <p role="status">{rows.length} results</p>
        {rows.map(row => <p key={row} style={{ color: "var(--text-default)", overflowWrap: "anywhere", paddingBlock: 6 }}>{row}</p>)}
    </Modal>;
}
async function open(id: string) {
    const owner = account();
    if (!owner) return;
    const token = ++revision;
    const storage = "hc-snapshot:" + owner + ":" + id;
    try {
        const baseline = await DataStore.get<Snapshot>(storage);
        if (token === revision && owner === account())
            openModal(props => <Report {...{ props, owner, id, baseline, storage }}/>, { modalKey });
    } catch { showToast({ text: "Could not load snapshot.", variant: "critical" }); }
}

export default definePlugin({
    name: "ServerDiff",
    description: "Save a local server snapshot and compare visible channels, role permissions and positions.",
    authors: [{ name: "dsghwww_41599", id: 0n }, { name: "HexCord", id: 0n }],
    tags: ["Servers", "Utility"],
    contextMenus: {
        "guild-context"(children, { guild }) {
            if (guild?.id) children.push(<Menu.MenuItem id="hc-diff" label="Compare server snapshot" action={() => open(guild.id)}/>);
        }
    },
    stop() { revision++; closeModal(modalKey); }
});
