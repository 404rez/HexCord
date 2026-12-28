// HexCord port of nightcord / src/nightcordplugins/lastSeen/index.tsx
/*
 * Nightcord, a Discord client mod
 * Copyright (c) 2024 contributors
 * SPDX-License-Identifier: GPL-3.0-or-later
 */
import definePlugin, { OptionType } from "@utils/types";
import { definePluginSettings } from "@api/Settings";
import { Menu, RelationshipStore } from "@webpack/common";

const settings = definePluginSettings({
    typing: { type: OptionType.BOOLEAN, default: false, description: "Include typing indicators" },
    reactions: { type: OptionType.BOOLEAN, default: true, description: "Include new reactions" }
});
const activity = new Map<string, { event: string; time: number; }>();
export function record(id: string, event: string) {
    if (id && RelationshipStore.isFriend(id)) activity.set(id, { event, time: Date.now() });
}
function clear() { activity.clear(); }

export default definePlugin({
    name: "LastSeen",
    description: "Show the latest interaction observed from a friend this session in their context menu.",
    authors: [{ name: "nightcord", id: 0n }, { name: "HexCord", id: 0n }],
    tags: ["Friends"],
    settings,
    flux: {
        LOGOUT: clear,
        RELATIONSHIP_REMOVE({ relationship }) { activity.delete(relationship?.id); },
        MESSAGE_CREATE({ message, optimistic }) { if (!optimistic) record(message?.author?.id, "Message"); },
        TYPING_START({ userId }) { if (settings.store.typing) record(userId, "Typing"); },
        MESSAGE_REACTION_ADD({ userId }) { if (settings.store.reactions) record(userId, "Reaction"); }
    },
    contextMenus: { "user-context"(items, { user }) {
        const last = user && activity.get(user.id);
        if (last && RelationshipStore.isFriend(user.id)) items.push(<Menu.MenuItem id="hc-last-seen" disabled
            label={"Last seen · " + last.event} subtext={new Date(last.time).toLocaleString()}/>);
    } },
    toolboxActions: { "Forget session interactions": clear },
    stop: clear
});
