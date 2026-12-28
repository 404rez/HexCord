// HexCord adaptation of Kernixcord · src/kernixcordplugins/lastOnline/index.tsx
/*
 * Vencord, a Discord client mod
 * Copyright (c) 2024 Vendicated and contributors
 * SPDX-License-Identifier: GPL-3.0-or-later
 */

import definePlugin from "@utils/types";
import { PresenceStore, RelationshipStore } from "@webpack/common";

const observed = new Map<string, number>();
function seed() {
    observed.clear();
    for (const id of RelationshipStore.getFriendIDs()) {
        if (["online", "idle", "dnd"].includes(PresenceStore.getStatus(id))) observed.set(id, 0);
    }
}
export default definePlugin({
    name: "LastOnline",
    description: "Show when a friend went offline in member rows, based on changes observed this session.",
    authors: [{ name: "feelslove", id: 0n }],
    dependencies: ["MemberListDecoratorsAPI"],
    start: seed,
    stop() { observed.clear(); },
    flux: {
        CONNECTION_OPEN: seed,
        LOGOUT() { observed.clear(); },
        RELATIONSHIP_REMOVE({ relationship }) { observed.delete(relationship?.id); },
        PRESENCE_UPDATES({ updates }) {
            for (const { user, status } of updates ?? []) {
                if (!user?.id || !RelationshipStore.isFriend(user.id)) continue;
                if (["online", "idle", "dnd"].includes(status)) observed.set(user.id, 0);
                else if (status === "offline" && observed.get(user.id) === 0) observed.set(user.id, Date.now());
            }
        }
    },
    renderMemberListDecorator({ user }) {
        const when = user && observed.get(user.id);
        if (!when) return null;
        return <small style={{ color: "var(--text-muted)" }} title={new Date(when).toLocaleString()}>
            Offline since {new Date(when).toLocaleTimeString([], { hour: "2-digit", minute: "2-digit" })}
        </small>;
    }
});
