/*
 * Vencord, a Discord client mod
 * Copyright (c) 2026 Vendicated and contributors
 * SPDX-License-Identifier: GPL-3.0-or-later
 */
// HexCord adaptation of OpenCord · src/mallcordplugins/friendOnlineNotify/index.ts
import definePlugin, { OptionType } from "@utils/types";
import { definePluginSettings } from "@api/Settings";
import { PresenceStore, RelationshipStore, showToast, UserStore } from "@webpack/common";

const settings = definePluginSettings({
    online: { type: OptionType.BOOLEAN, default: true, description: "Notify when friends sign in" },
    offline: { type: OptionType.BOOLEAN, default: false, description: "Notify when friends go offline" },
    ignoreMobile: { type: OptionType.BOOLEAN, default: false, description: "Ignore mobile-only sessions" }
});
const online = new Set<string>();
function seed() {
    online.clear();
    for (const id of RelationshipStore.getFriendIDs())
        if (PresenceStore.getStatus(id) !== "offline") online.add(id);
}

export default definePlugin({
    name: "FriendOnlineNotify",
    description: "Show local alerts when friends come online or go offline.",
    authors: [{ name: "Sharp", id: 0n }, { name: "HexCord", id: 0n }],
    tags: ["Friends", "Notifications"],
    settings,
    start: seed,
    stop() { online.clear(); },
    flux: {
        CONNECTION_OPEN: seed,
        LOGOUT() { online.clear(); },
        RELATIONSHIP_REMOVE({ relationship }) { online.delete(relationship?.id); },
        PRESENCE_UPDATES({ updates }) {
            const me = UserStore.getCurrentUser()?.id;
            if (!me) return;
            for (const { user, status, clientStatus } of updates ?? []) {
                if (!user?.id || !status || !RelationshipStore.isFriend(user.id)) continue;
                const was = online.has(user.id);
                const now = status !== "offline" && status !== "invisible";
                if (now) online.add(user.id);
                else online.delete(user.id);
                if (was === now || !(now ? settings.store.online : settings.store.offline) ||
                    PresenceStore.getStatus(me) === "dnd") continue;
                if (settings.store.ignoreMobile && clientStatus?.mobile && !clientStatus.web && !clientStatus.desktop) continue;
                const friend = UserStore.getUser(user.id);
                if (friend) showToast({ text: friend.username + (now ? " came online" : " went offline") });
            }
        }
    }
});
