/*
 * nightcord adaptation for HexCord
 * Copyright (c) 2026 Vendicated and contributors
 * SPDX-License-Identifier: GPL-3.0-or-later
 */
import { definePluginSettings } from "@api/Settings";
import { openUserProfile } from "@utils/discord";
import { GuildMemberStore, GuildStore, RelationshipStore, UserStore } from "@webpack/common";
import { searchDialog } from "../CommandPalette/search";
import definePlugin, { OptionType } from "@utils/types";

const settings = definePluginSettings({
    nicknames: { type: OptionType.BOOLEAN, default: true, description: "Search server nicknames" },
    blocked: { type: OptionType.BOOLEAN, default: false, description: "Include blocked accounts" }
});
export function results(input: string) {
    const query = input.trim().replace(/^@/, "").toLowerCase();
    if (query.length < 2) return [];
    const matches = new Map<string, string>();
    for (const user of Object.values(UserStore.getUsers())) {
        if ([user.id, user.username, user.globalName].some(value => value?.toLowerCase().includes(query)))
            matches.set(user.id, user.globalName || user.username);
    }
    if (settings.store.nicknames)
        for (const guild of Object.values(GuildStore.getGuilds()))
            for (const member of GuildMemberStore.getMembers(guild.id))
                if (member.nick?.toLowerCase().includes(query)) matches.set(member.userId, member.nick + " · " + guild.name);
    return [...matches].filter(([id]) => UserStore.getUser(id) && (settings.store.blocked || !RelationshipStore.isBlocked(id)))
        .sort(([a], [b]) => Number(b === query) - Number(a === query))
        .slice(0, 40).map(([id, name]) => ({ label: name, detail: "@" + UserStore.getUser(id).username + " · " + id, run: () => openUserProfile(id) }));
}

export default definePlugin({
    name: "ValidSearch",
    description: "Alt+Shift+Y searches cached users by username, nickname or ID and opens their profiles.",
    authors: [{ name: "Nightcord", id: 0n }],
    tags: ["Utility", "Servers"],
    settings,
    ...searchDialog("Find cached users", "Y", "Type at least two characters. Enter opens the first profile.", results)
});
