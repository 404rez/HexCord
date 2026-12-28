/*
 * TestCord adaptation for HexCord
 * Copyright (c) 2026 Vendicated and contributors
 * SPDX-License-Identifier: GPL-3.0-or-later
 */
import { Button } from "@components/Button";
import { openUserProfile } from "@utils/discord";
import { closeModal, GuildMemberStore, GuildStore, Menu, Modal, openModal, RelationshipStore, TextInput, UserStore, useState, useStateFromStores } from "@webpack/common";
import definePlugin from "@utils/types";

const key = "hc-staff-list";
export function scan(id: string) {
    return GuildMemberStore.getMembers(id).flatMap(m => {
        const user = UserStore.getUser(m.userId);
        if (!user || RelationshipStore.isBlocked(m.userId)) return [];
        if (!(Number(user.publicFlags) & 1)) return [];
        const detail = "Discord staff badge";
        return [{ id: user.id, label: user.username, detail }];
    });
}
function menu(items: any[], { guild }: any) {
    if (!guild) return;
    items.push(<Menu.MenuItem id={key} label="Find staff badges" action={() => {
        const results = scan(guild.id);
        const account = UserStore.getCurrentUser()?.id;
        function Panel() {
            const [query, search] = useState("");
            const [limit, expand] = useState(50);
            const visible = useStateFromStores([UserStore, GuildStore], () => account === UserStore.getCurrentUser()?.id && !!GuildStore.getGuild(guild.id));
            if (!visible) return null;
            const matches = results.filter(r => (r.label + " " + r.id).toLowerCase().includes(query.trim().toLowerCase()));
            return <div style={{ color: "var(--text-normal)", display: "grid", gap: 8 }}>
                <TextInput label="Search by username or ID" value={query} onChange={search} />
                <p>{matches.length} matches in local cache. Results can be incomplete.</p>
                {matches.slice(0, limit).map(r => <Button key={r.id} variant="secondary" onClick={() => openUserProfile(r.id)}>{r.label} · {r.detail}</Button>)}
                {limit < matches.length && <Button onClick={() => expand(limit + 50)}>Show more</Button>}
            </div>;
        }
        openModal(props => <Modal {...props} title={guild.name + " · Find staff badges"}><Panel /></Modal>, { modalKey: key });
    }} />);
}

export default definePlugin({
    name: "StaffScanner",
    description: "Find cached server members with a public Discord staff badge. No remote member requests.",
    authors: [{ name: "x2b", id: 0n }, { name: "irritably", id: 0n }],
    tags: ["Utility", "Servers"],
    contextMenus: { "guild-context": menu, "guild-header-popout": menu },
    stop() { closeModal(key); }
});
