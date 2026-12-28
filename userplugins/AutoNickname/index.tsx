/*
 * Esharq adaptation for HexCord
 * Copyright (c) 2026 Vendicated and contributors
 * SPDX-License-Identifier: GPL-3.0-or-later
 */
import { definePluginSettings } from "@api/Settings";
import { Button } from "@components/Button";
import { closeModal, GuildStore, Menu, Modal, openModal, PermissionsBits, PermissionStore, RestAPI, showToast, TextInput, UserStore, useState } from "@webpack/common";
import definePlugin, { OptionType } from "@utils/types";

const settings = definePluginSettings({
    targets: { type: OptionType.CUSTOM, default: {} as Record<string, string> }
});
const key = "hc-auto-nick";
const pending = new Set<string>();
const last = new Map<string, number>();
function canChange(id: string) {
    const guild = GuildStore.getGuild(id);
    return guild && PermissionStore.can(PermissionsBits.CHANGE_NICKNAME, guild);
}
export async function restore(id: string, owner: string, nick: string) {
    const target = owner + ":" + id;
    if (pending.has(target) || !canChange(id) || owner !== UserStore.getCurrentUser()?.id) return false;
    pending.add(target);
    last.set(target, Date.now());
    try {
        await RestAPI.patch({ url: "/guilds/" + id + "/members/@me", body: { nick } });
        return true;
    } catch { showToast({ text: "Unable to update your nickname.", variant: "critical" }); return false; }
    finally { pending.delete(target); }
}
let generation = 0;
function menu(items: any[], { guild }: any) {
    if (!guild || !canChange(guild.id)) return;
    const owner = UserStore.getCurrentUser().id;
    const target = owner + ":" + guild.id;
    const token = generation;
    function Editor() {
        const [name, rename] = useState(settings.store.targets[target] ?? "");
        const [busy, lock] = useState(false);
        // AntiNickname (Esharq) also protects the absence of a server nickname.
        async function save(clear = false) {
            if (token !== generation || (!clear && !name.trim())) return;
            const requested = clear ? "" : name.trim();
            lock(true);
            const ok = await restore(guild.id, owner, requested);
            lock(false);
            if (!ok || token !== generation) return;
            settings.store.targets = { ...settings.store.targets, [target]: requested };
            closeModal(key);
        }
        return <div style={{ display: "grid", gap: 8 }}>
            <TextInput label="Your nickname on this server" value={name} onChange={rename} maxLength={32} />
            <Button disabled={busy || !name.trim()} onClick={()=>save()}>Apply and restore on changes</Button>
            <Button variant="secondary" disabled={busy} onClick={() => save(true)}>Use my profile name and reset future nicknames</Button>
            <Button variant="secondary" disabled={busy} onClick={() => {
                const targets = { ...settings.store.targets };
                delete targets[target];
                settings.store.targets = targets;
                closeModal(key);
            }}>Stop restoring on this server</Button>
        </div>;
    }
    items.push(<Menu.MenuItem id={key} label="My automatic nickname" action={() => openModal(props =>
        <Modal {...props} title={guild.name}><Editor /></Modal>, { modalKey: key })} />);
}

export default definePlugin({
    name: "AutoNickname",
    description: "Save a personal server nickname and restore it automatically if it changes, at most once per hour per server.",
    authors: [{ name: "x2b", id: 0n }],
    tags: ["Utility", "Servers"],
    settings,
    contextMenus: { "guild-context": menu, "guild-header-popout": menu },
    flux: {
        GUILD_MEMBER_UPDATE(event: any) {
            const id = event.guildId ?? event.guild_id;
            const owner = event.user?.id ?? event.userId ?? event.member?.user?.id;
            const nick = event.nick !== undefined ? event.nick : event.member?.nick;
            const target = owner + ":" + id;
            const desired = settings.store.targets[target];
            if (desired === undefined || nick === undefined || desired === (nick ?? "") || owner !== UserStore.getCurrentUser()?.id) return;
            if (Date.now() - (last.get(target) ?? 0) >= 3600000) void restore(id, owner, desired);
        }
    },
    stop() { generation++; closeModal(key); }
});
