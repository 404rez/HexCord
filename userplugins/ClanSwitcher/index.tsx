// HexCord port of Endcord / src/plugins/ClanSwitcher/index.ts
/*
 * Endcord, a Discord client mod
 * Copyright (c) 2026 Vendicated and contributors
 * SPDX-License-Identifier: GPL-3.0-or-later
 */
import definePlugin from "@utils/types";
import { Button } from "@components/Button";
import { isPluginEnabled } from "@api/PluginManager";
import { GuildStore, Modal, RestAPI, TextInput, UserStore, closeModal, openModal, showToast, useState, useStateFromStores } from "@webpack/common";

const key = "hc-clan-switch";
export function choices(filter: string) {
    const term = filter.trim().toLowerCase();
    return Object.values(GuildStore.getGuilds()).filter(g => g.profile?.tag &&
        (g.name + " " + g.profile.tag).toLowerCase().includes(term)).sort((a,b) => a.name.localeCompare(b.name));
}
export function body(id: string) {
    if (id && !GuildStore.getGuild(id)?.profile?.tag) throw Error("Unavailable tag");
    return { identity_enabled: !!id, identity_guild_id: id || null };
}
function Panel() {
    const user = useStateFromStores([UserStore], () => UserStore.getCurrentUser());
    const [query, search] = useState("");
    const [selected, select] = useState<{ id: string; tag: string; owner: string; }>();
    const [busy, lock] = useState(false);
    const list = useStateFromStores([GuildStore], () => choices(query), [query]);
    if (!user || !isPluginEnabled("ClanSwitcher")) return <p>Enable to select a server tag.</p>;
    const current = user.primaryGuild;
    async function apply() {
        if (busy || !selected || selected.owner !== UserStore.getCurrentUser()?.id || !isPluginEnabled("ClanSwitcher")) return;
        lock(true);
        try {
            if (selected.id && selected.tag !== GuildStore.getGuild(selected.id)?.profile?.tag) throw Error();
            await RestAPI.put({ url: "/users/@me/clan", body: body(selected.id) });
            showToast({ text: "Server tag updated." });
            select(undefined);
        } catch { showToast({ text: "Unable to update your server tag.", variant: "critical" }); }
        finally { lock(false); }
    }
    return <div style={{ display: "grid", gap: 8 }}>
        <p>Current tag · {current?.identityEnabled ? current.tag : "None"}</p>
        <TextInput label="Search servers and tags" value={query} onChange={search}/>
        <div style={{ maxHeight: 240, overflowY: "auto" }}>
            {list.map(g => <Button key={g.id} variant="secondary" disabled={busy}
                onClick={() => select({ id: g.id, tag: g.profile!.tag!, owner: user.id })}>
                {g.profile?.tag} · {g.name}
            </Button>)}
            {!list.length && <p>No matching server tags available.</p>}
        </div>
        <Button variant="secondary" disabled={busy} onClick={() => select({ id: "", tag: "", owner: user.id })}>Hide my tag</Button>
        {selected?.owner === user.id && <Button disabled={busy} onClick={apply}>
            {selected.id ? "Confirm displaying " + selected.tag + " on your profile" : "Confirm hiding tag"}
        </Button>}
    </div>;
}

export default definePlugin({
    name: "ClanSwitcher",
    description: "Switch your visible server tag from a list of joined servers. Preview each choice before applying.",
    authors: [{ name: "rootpoi", id: 0n }, { name: "HexCord", id: 0n }],
    tags: ["Servers", "Appearance"],
    settingsAboutComponent: Panel,
    toolboxActions: { "Switch server tag": () => openModal(props =>
        <Modal {...props} title="Server tag"><Panel/></Modal>, { modalKey: key }) },
    stop() { closeModal(key); }
});
