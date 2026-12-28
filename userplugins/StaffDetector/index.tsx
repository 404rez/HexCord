// HexCord port of evencord / src/esharqplugins/StaffDetector/index.tsx
/*
 * Vencord, a Discord client mod
 * Copyright (c) 2026 Vendicated and contributors
 * SPDX-License-Identifier: GPL-3.0-or-later
 */
import definePlugin, { OptionType } from "@utils/types";
import { definePluginSettings } from "@api/Settings";
import { ChannelStore, GuildMemberStore, GuildRoleStore, GuildStore, PermissionsBits, SelectedChannelStore, StreamerModeStore, UserStore, VoiceStateStore, showToast } from "@webpack/common";

const settings = definePluginSettings({
    moderators: { type: OptionType.BOOLEAN, default: true, description: "Include members who can kick, ban or move members" },
    leave: { type: OptionType.BOOLEAN, default: true, description: "Show departure notices" },
    bots: { type: OptionType.BOOLEAN, default: false, description: "Include bots" }
});
export function staff(guild: string, id: string) {
    const user = UserStore.getUser(id);
    if (!user || id === UserStore.getCurrentUser()?.id || (user.bot && !settings.store.bots)) return false;
    if (GuildStore.getGuild(guild)?.ownerId === id) return true;
    const roles = GuildRoleStore.getRolesSnapshot(guild);
    const mask = PermissionsBits.ADMINISTRATOR | (settings.store.moderators ?
        PermissionsBits.KICK_MEMBERS | PermissionsBits.BAN_MEMBERS | PermissionsBits.MOVE_MEMBERS : 0n);
    return !!roles && [guild, ...GuildMemberStore.getMember(guild, id)?.roles ?? []].some(role =>
        !!((roles[role]?.permissions ?? 0n) & mask));
}
let room: string | null | undefined;
let members = new Set<string>();
export function refresh(quiet = false) {
    const current = SelectedChannelStore.getVoiceChannelId();
    const guild = current && ChannelStore.getChannel(current)?.guild_id;
    const next = new Set(current && guild ? Object.keys(VoiceStateStore.getVoiceStatesForChannel(current) ?? {}) : []);
    if (!quiet && current && current === room && guild && !StreamerModeStore.enabled) {
        const changes = [...next].filter(id => !members.has(id));
        if (settings.store.leave) changes.push(...[...members].filter(id => !next.has(id)));
        for (const id of changes) if (staff(guild, id)) {
            showToast({ text: "Staff · " + UserStore.getUser(id).username + (next.has(id) ? " joined voice" : " left voice") });
        }
    }
    room = current;
    members = next;
}
let active = false;
function reset() { room = undefined; members.clear(); }

export default definePlugin({
    name: "StaffDetector",
    description: "Announce server owners, administrators and moderators entering or leaving your active call.",
    authors: [{ name: "Irritably and zFrxncesck1", id: 0n }, { name: "HexCord", id: 0n }],
    tags: ["Voice", "Servers"],
    settings,
    start() { active = true; refresh(true); },
    stop() { active = false; reset(); },
    flux: {
        LOGOUT: reset,
        VOICE_STATE_UPDATES() { queueMicrotask(() => { if (active) refresh(); }); }
    }
});
