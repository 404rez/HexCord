// HexCord adaptation of Kernixcord · src/kernixcordplugins/lastOnline/index.tsx
/*
 * Vencord, a Discord client mod
 * Copyright (c) 2024 Vendicated and contributors
 * SPDX-License-Identifier: GPL-3.0-or-later
 */

import definePlugin from "@utils/types";
import { Menu, PresenceStore, RelationshipStore, StreamerModeStore } from "@webpack/common";

const observed = new Map<string, number>();
// LastOnlineTracker (evencord, k1ng_op and LOSTSTR) relative time in friend menus.
export function ago(ms:number){
    const mins=Math.floor(Math.max(0,ms)/60000);
    if(!mins)return "just now";
    if(mins<60)return mins+"m ago";
    if(mins<1440)return Math.floor(mins/60)+"h ago";
    return Math.floor(mins/1440)+"d ago";
}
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
    contextMenus: { "user-context"(items,{user}) {
        const when=user && observed.get(user.id);
        if (!when || !RelationshipStore.isFriend(user.id) || StreamerModeStore.enabled) return;
        items.push(<Menu.MenuItem id="hc-offline-ago" label={"Went offline "+ago(Date.now()-when)} disabled/>);
    } },
    renderMemberListDecorator({ user }) {
        if(StreamerModeStore.enabled)return null;
        const when = user && observed.get(user.id);
        if (!when) return null;
        return <small style={{ color: "var(--text-muted)" }} title={new Date(when).toLocaleString()}>
            Offline since {new Date(when).toLocaleTimeString([], { hour: "2-digit", minute: "2-digit" })}
        </small>;
    }
});
