/*
 * Vencord, a Discord client mod
 * Copyright (c) 2025 Vendicated and contributors
 * SPDX-License-Identifier: GPL-3.0-or-later
 */
// HexCord adaptation of Equicord · src/equicordplugins/moreUserTags/index.tsx
import definePlugin, { OptionType } from "@utils/types";
import { definePluginSettings } from "@api/Settings";
import { GuildMemberStore, GuildRoleStore, GuildStore, PermissionsBits, SelectedGuildStore } from "@webpack/common";

const settings = definePluginSettings({
    list: { type: OptionType.BOOLEAN, default: true, description: "Include member list" },
    bots: { type: OptionType.BOOLEAN, default: false, description: "Include bot accounts" },
    mods: { type: OptionType.BOOLEAN, default: true, description: "Label moderators with kick, ban or timeout rights" },
    webhooks: { type: OptionType.BOOLEAN, default: true, description: "Label webhook messages" }
});
export function label(guild: string | null | undefined, user?: { id: string; bot?: boolean; }, hook?: string | null) {
    if (!guild || !user) return null;
    if (hook) return settings.store.webhooks ? "Webhook" : null;
    if (user.bot && !settings.store.bots) return null;
    if (GuildStore.getGuild(guild)?.ownerId === user.id) return "Owner";
    const member = GuildMemberStore.getMember(guild, user.id);
    if (!member) return null;
    const bits = PermissionsBits;
    let permissions = 0n;
    for (const id of [guild, ...member.roles]) permissions |= BigInt(GuildRoleStore.getRole(guild, id)?.permissions ?? 0);
    if (permissions & bits.ADMINISTRATOR) return "Admin";
    if (settings.store.mods && (permissions & (bits.BAN_MEMBERS | bits.KICK_MEMBERS | bits.MODERATE_MEMBERS))) return "Mod";
    return null;
}
function badge(text: string | null) {
    return text ? <small title="Local server role indicator" style={{ marginInline: 4, color: "var(--text-muted)" }}>{text}</small> : null;
}

export default definePlugin({
    name: "MoreUserTags",
    description: "Identify webhooks, owners and members with server-wide admin or moderation permissions.",
    authors: [{ name: "Cyn, TheSun, RyanCaoDev, LordElias, AutumnVN, Hen and meowabyte", id: 0n }, { name: "HexCord", id: 0n }],
    tags: ["Roles", "Chat", "Servers"],
    settings,
    dependencies: ["MessageDecorationsAPI", "MemberListDecoratorsAPI"],
    renderMessageDecoration: ({ message, channel }) => badge(label(channel?.guild_id, message?.author, message?.webhookId)),
    renderMemberListDecorator: ({ user, type }) => type === "guild" && settings.store.list ? badge(label(SelectedGuildStore.getGuildId(), user)) : null
});
