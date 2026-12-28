/*
 * Vencord, a Discord client mod
 * Copyright (c) 2024 Vendicated and contributors
 * SPDX-License-Identifier: GPL-3.0-or-later
 */
// HexCord adaptation of Equicord · src/equicordplugins/friendshipRanks/index.tsx
import definePlugin, { OptionType } from "@utils/types";
import { definePluginSettings } from "@api/Settings";
import { RelationshipStore } from "@webpack/common";

const settings = definePluginSettings({
    messages: { type: OptionType.BOOLEAN, default: false, description: "Show milestone beside messages too" }
});
const tiers = [[1825,"5y"], [730,"2y"], [365,"1y"], [180,"6mo"], [90,"3mo"], [30,"1mo"], [0,"New"]] as const;
export function rank(id: string) {
    if (!id || !RelationshipStore.isFriend(id)) return null;
    const days = Math.floor((Date.now() - Date.parse(RelationshipStore.getSince(id))) / 86400000);
    const tier = tiers.find(([start]) => days >= start);
    if (!tier) return null;
    return <span title={"Friends for " + days + " days"} style={{ marginInline: 4, fontSize: 12 }}>★ {tier[1]}</span>;
}

export default definePlugin({
    name: "FriendshipRanks",
    description: "Show friendship milestones on profiles and optionally beside message authors.",
    authors: [{ name: "Samwich and lucabeyer", id: 0n }, { name: "HexCord", id: 0n }],
    tags: ["Friends", "Utility"],
    settings,
    dependencies: ["BadgeAPI", "MessageDecorationsAPI"],
    userProfileBadge: {
        id: "hc-friendship", key: "hc-friendship",
        shouldShow: ({ userId }) => RelationshipStore.isFriend(userId),
        component: ({ userId }) => rank(userId)
    },
    renderMessageDecoration: ({ message }) => settings.store.messages ? rank(message?.author?.id) : null
});
