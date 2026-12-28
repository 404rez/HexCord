/*
 * Vencord, a Discord client mod
 * Copyright (c) 2024 Vendicated and contributors
 * SPDX-License-Identifier: GPL-3.0-or-later
 */
// HexCord adaptation of TestCord · src/testcordplugins/relationshipIndicators/index.tsx
import definePlugin, { OptionType } from "@utils/types";
import { definePluginSettings } from "@api/Settings";
import { RelationshipStore } from "@webpack/common";

const settings = definePluginSettings({
    list: { type: OptionType.BOOLEAN, default: true, description: "Show in member and DM lists" },
    messages: { type: OptionType.BOOLEAN, default: true, description: "Show beside message authors" },
    badges: { type: OptionType.BOOLEAN, default: true, description: "Show in profiles" }
});
const states: Record<number, [string,string]> = {
    1: ["♥", "Friend"], 2: ["⊘", "Blocked"], 3: ["↙", "Incoming request"], 4: ["↗", "Outgoing request"]
};
export function indicator(id?: string) {
    const pair = id && states[RelationshipStore.getRelationshipType(id)];
    return pair ? <span role="img" aria-label={pair[1]} title={pair[1]} style={{ marginInline: 3 }}>{pair[0]}</span> : null;
}

export default definePlugin({
    name: "RelationshipIndicators",
    description: "Show friend, pending and blocked indicators on messages, member rows and profiles.",
    authors: [{ name: "x2b", id: 0n }, { name: "HexCord", id: 0n }],
    tags: ["Friends", "Utility"],
    settings,
    dependencies: ["MessageDecorationsAPI", "MemberListDecoratorsAPI", "BadgeAPI"],
    renderMemberListDecorator: ({ user }) => settings.store.list ? indicator(user?.id) : null,
    renderMessageDecoration: ({ message }) => settings.store.messages ? indicator(message?.author?.id) : null,
    userProfileBadge: {
        id: "hc-relationship", key: "hc-relationship",
        shouldShow: ({ userId }) => settings.store.badges && !!states[RelationshipStore.getRelationshipType(userId)],
        component: ({ userId }) => indicator(userId)
    }
});
