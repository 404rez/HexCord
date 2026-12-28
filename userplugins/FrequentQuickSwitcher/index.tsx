/*
 * Equicord adaptation for HexCord
 * Copyright (c) 2024 Vendicated and contributors
 * SPDX-License-Identifier: GPL-3.0-or-later
 */
import { ChannelRouter, ChannelStore, GuildStore, PermissionStore, PermissionsBits, UserSettingsActionCreators } from "@webpack/common";
import { searchDialog } from "../CommandPalette/search";
import definePlugin from "@utils/types";

export function findChannels(query: string) {
    const records = UserSettingsActionCreators.FrecencyUserSettingsActionCreators?.getCurrentValue?.()?.guildAndChannelFrecency?.guildAndChannels ?? {};
    return Object.entries(records as Record<string, { totalUses: number; }>).flatMap(([id, value]) => {
        const c = ChannelStore.getChannel(id);
        if (!c?.guild_id || !c.name || !PermissionStore.can(PermissionsBits.VIEW_CHANNEL, c)) return [];
        const label = "#" + c.name + " · " + (GuildStore.getGuild(c.guild_id)?.name ?? "Server");
        if (!label.toLowerCase().includes(query.toLowerCase())) return [];
        return [{ label, count: value.totalUses, run: () => ChannelRouter.transitionToChannel(id) }];
    }).sort((a, b) => b.count - a.count).slice(0, 20);
}

export default definePlugin({
    name: "FrequentQuickSwitcher",
    description: "Alt+Shift+F searches channels ranked by Discord’s recorded usage count.",
    authors: [{ name: "Samwich", id: 0n }],
    tags: ["Utility", "Shortcuts"],
    ...searchDialog("Frequent channels", "F", "Search by channel or server. Enter opens the top match.", findChannels)
});
