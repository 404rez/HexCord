// HexCord port of Kernixcord / src/kernixcordplugins/messageNitroBadge/index.tsx
/*
 * Vencord, a Discord client mod
 * Copyright (c) 2025 Vendicated and contributors
 * SPDX-License-Identifier: GPL-3.0-or-later
 */
import definePlugin, { OptionType } from "@utils/types";
import { definePluginSettings } from "@api/Settings";
import { GuildMemberStore, GuildRoleStore, React, UserStore } from "@webpack/common";

const settings = definePluginSettings({
    preferRole: { type: OptionType.BOOLEAN, default: false, description: "Hide the local badge when one of your roles has an icon" }
});
const listeners = new Set<() => void>();
let active = false;
function toggle(value: boolean) { active = value; listeners.forEach(fn => fn()); }
function listen(fn: () => void) { listeners.add(fn); return () => { listeners.delete(fn); }; }
export function visible(guild: string, author: string, preferRole: boolean) {
    const me = UserStore.getCurrentUser();
    if (!active || !guild || !me?.id || author !== me.id || !me.premiumType) return false;
    if (!preferRole) return true;
    const roles = GuildRoleStore.getRolesSnapshot(guild);
    return !GuildMemberStore.getMember(guild, me.id)?.roles.some(id => roles?.[id]?.icon || roles?.[id]?.unicodeEmoji);
}
function Badge({ guild, author }: { guild: string; author: string; }) {
    const { preferRole } = settings.use(["preferRole"]);
    const running = React.useSyncExternalStore(listen, () => active);
    return running && visible(guild, author, preferRole) ?
        <img alt="Nitro subscriber" title="Local subscriber badge" width={16} height={16}
            src="https://cdn.discordapp.com/badge-icons/2ba85e8026a8614b640c2837bcdfe21b.png"/> : null;
}

export default definePlugin({
    name: "MessageNitroBadge",
    description: "Show your current subscriber badge locally beside your own server messages, optionally yielding to role icons.",
    authors: [{ name: "feelslove", id: 0n }, { name: "HexCord", id: 0n }],
    tags: ["Appearance", "Chat"],
    settings, dependencies: ["MessageDecorationsAPI"],
    renderMessageDecoration({ message, channel }) {
        return channel?.guild_id && message?.author?.id === UserStore.getCurrentUser()?.id ?
            <Badge guild={channel.guild_id} author={message.author.id}/> : null;
    },
    start() { toggle(true); },
    stop() { toggle(false); }
});
