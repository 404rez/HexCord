/*
 * Kernixcord adaptation for HexCord
 * Copyright (c) 2024 Vendicated and contributors
 * SPDX-License-Identifier: GPL-3.0-or-later
 */
import type { Guild, Role } from "@vencord/discord-types";
import { Constants, GuildRoleStore, GuildStore, Menu, PermissionsBits, PermissionStore, RestAPI, UserStore } from "@webpack/common";
import { reviewDialog } from "../DuplicateCategory/review";
import definePlugin from "@utils/types";

const dialog = reviewDialog("hc-duplicate-role");
export function payload(role: Role, name: string, copy: boolean) {
    return { name, color: role.color, permissions: copy ? String(role.permissions) : "0", mentionable: role.mentionable, hoist: role.hoist };
}
export function eligible(guild: Guild, role: Role) {
    return guild && role && !role.managed && role.id !== guild.id && PermissionStore.can(PermissionsBits.MANAGE_ROLES, guild)
        && (guild.ownerId === UserStore.getCurrentUser()?.id || PermissionStore.isRoleHigher(guild, PermissionStore.getHighestRole(guild), role));
}
function menu(children: any[], { role, guild }: { role: Role; guild?: Guild; }) {
    if (!role) return;
    const target = guild ?? GuildStore.getGuild(role.guildId);
    if (!eligible(target, role)) return;
    const flags = Object.entries(PermissionsBits).filter(([, bit]) => typeof bit === "bigint" && (role.permissions & bit) === bit && bit > 0n).map(([name]) => name);
    children.push(<Menu.MenuItem id="hc-duplicate-role" label="Duplicate role…" action={() => dialog.open({
        title: "Duplicate role", destination: target.name, initial: role.name,
        summary: "No members or channel overrides will be copied. Source permissions · " + (flags.join(", ") || String(role.permissions)),
        async submit(name, copy) {
            const current = GuildRoleStore.getRolesSnapshot(target.id)[role.id];
            if (!eligible(GuildStore.getGuild(target.id), current) || current.permissions !== role.permissions) throw Error();
            await RestAPI.post({ url: Constants.Endpoints.GUILD_ROLES(target.id), body: payload(current, name, copy) });
        }
    })} />);
}

export default definePlugin({
    name: "RoleDuplication",
    description: "Create an unassigned copy of a manageable role from the server role menu. Review permissions before creating.",
    authors: [{ name: "feelslove", id: 0n }],
    tags: ["Utility", "Servers"],
    contextMenus: { "guild-settings-role-context": menu, "role-context": menu },
    stop: dialog.stop
});
