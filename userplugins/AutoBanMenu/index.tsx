// HexCord port of TestCord / src/testcordplugins/autoBanMenu/index.tsx
/*
 * Vencord, a Discord client mod
 * Copyright (c) 2026 Vendicated and contributors
 * SPDX-License-Identifier: GPL-3.0-or-later
 */
import definePlugin from "@utils/types";
import { Button } from "@components/Button";
import { saveFile } from "@utils/web";
import { GuildStore, Menu, Modal, PermissionStore, PermissionsBits, RestAPI, TextInput, UserStore, closeModal, openModal, useEffect, useRef, useState } from "@webpack/common";

const key = "hc-ban-lists";
interface Row { id: string; reason: string; }
export function parse(rows: unknown): Row[] {
    if (!Array.isArray(rows) || rows.length > 20000) throw Error();
    const seen = new Set<string>();
    const result: Row[] = [];
    for (const r of rows) {
        if (!r || typeof r.id !== "string" || !/^\d{15,20}$/.test(r.id) ||
            (r.reason != null && typeof r.reason !== "string")) throw Error();
        if (!seen.has(r.id)) result.push({ id: r.id, reason: (r.reason ?? "").slice(0,512) });
        seen.add(r.id);
    }
    return result;
}
export function compare(here: Row[], other: Row[]) {
    const current = new Map(here.map(r => [r.id, r.reason]));
    const incoming = new Set(other.map(r => r.id));
    return [
        ...other.filter(r => current.get(r.id) !== r.reason).map(r => ({
            ...r, note: current.has(r.id) ? "Different reason · local " + current.get(r.id) : "File only"
        })),
        ...here.filter(r => !incoming.has(r.id)).map(r => ({ ...r, note: "Server only" }))
    ];
}
export function allowed(id: string, owner: string) {
    const g = GuildStore.getGuild(id);
    return !!owner && owner === UserStore.getCurrentUser()?.id && g && PermissionStore.can(PermissionsBits.BAN_MEMBERS, g);
}
function Viewer({ id, owner }: { id: string; owner: string; }) {
    const [rows, set] = useState<Row[]>([]);
    const [incoming, read] = useState<Row[]>();
    const [query, search] = useState("");
    const [done, finish] = useState(false);
    const [busy, lock] = useState(false);
    const [error, fail] = useState("");
    const [limit, page] = useState(100);
    const current = useRef(true);
    useEffect(() => { current.current = true; return () => { current.current = false; }; }, []);
    async function load(file?: File) {
        if (busy || !allowed(id, owner)) return;
        lock(true); fail("");
        try {
            if (file) {
                if (file.size > 4_000_000) throw Error();
                const data = JSON.parse(await file.text());
                if (current.current && allowed(id, owner)) read(parse(data.users));
            } else {
                const { body } = await RestAPI.get({ url: "/guilds/" + id + "/bans",
                    query: { limit: 500, after: rows.at(-1)?.id ?? "0" } });
                if (!current.current || !allowed(id, owner)) return;
                const next = parse([...rows,...body.map(b => ({ id: b.user.id, reason: b.reason }))]);
                if (next.length === rows.length && body.length) throw Error();
                set(next); finish(body.length < 500);
            }
        } catch { fail(file ? "Invalid list or file exceeds 4 MB." : "Check permissions or list size. Limit is 20,000 bans."); }
        finally { lock(false); }
    }
    const display = incoming ? compare(rows, incoming) : rows.map(r => ({ ...r, note: "" }));
    const filtered = display.filter(r => (r.id + " " + r.note + " " + r.reason).toLowerCase().includes(query.toLowerCase()));
    return <div>
        <p>{rows.length} server bans loaded. Exported files contain private IDs and reasons. Imports are local comparisons only.</p>
        <Button disabled={busy || done} onClick={() => load()}>Load next 500</Button>
        <Button variant="secondary" disabled={!rows.length || busy} onClick={() => {
            if (allowed(id, owner)) saveFile(new File([JSON.stringify({ version: "1.0", users: rows })],
                "server-bans-" + id + ".json", { type: "application/json" }));
        }}>Export loaded entries</Button>
        <p>Load all entries before comparing lists.</p>
        <input aria-label="Compare a ban list" type="file" accept=".json" disabled={!done || busy} onChange={e => {
            const file = e.target.files?.[0]; if (file) void load(file); e.target.value = "";
        }}/>
        {incoming && <Button onClick={() => read(undefined)}>End comparison</Button>}
        <p role="status">{error || filtered.length + (incoming ? " differences" : " entries")}</p>
        <TextInput label="Search IDs or reasons" value={query} onChange={search}/>
        {filtered.slice(0,limit).map(r => <p key={r.id}>{r.id} · {r.reason || "No reason"} {r.note}</p>)}
        {limit < filtered.length && <Button onClick={() => page(limit + 100)}>Show more</Button>}
    </div>;
}
function menu(items: any[], { guild }: any) {
    const owner = UserStore.getCurrentUser()?.id;
    if (!guild || !allowed(guild.id, owner)) return;
    items.push(<Menu.MenuItem id={key} label="Review ban lists" action={() => openModal(props =>
        <Modal {...props} title={guild.name}><Viewer owner={owner} id={guild.id}/></Modal>, { modalKey: key })}/>);
}

export default definePlugin({
    name: "AutoBanMenu",
    description: "Browse server bans, export a private reason list and compare imported lists without applying bans.",
    authors: [{ name: "dot", id: 0n }, { name: "HexCord", id: 0n }],
    tags: ["Servers"],
    contextMenus: { "guild-context": menu, "guild-header-popout": menu },
    flux: { LOGOUT() { closeModal(key); } },
    stop() { closeModal(key); }
});
