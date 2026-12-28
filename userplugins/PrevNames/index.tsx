// HexCord port of nightcord / src/nightcordplugins/PrevNames/index.tsx
/*
 * Nightcord, a Discord client mod
 * Copyright (c) 2026 Vendicated and contributors
 * SPDX-License-Identifier: GPL-3.0-or-later
 */
import definePlugin from "@utils/types";
import { Menu, RelationshipStore, UserStore } from "@webpack/common";

const names = new Map<string, string[]>();
export function track(id: string) {
    if (!RelationshipStore.isFriend(id)) return;
    const user = UserStore.getUser(id);
    if (!user?.username) return;
    const text = (user.globalName ? user.globalName + " · " : "") + "@" + user.username;
    const history = names.get(id) ?? [];
    if (history[0] !== text) names.set(id, [text, ...history].slice(0, 12));
}
function seed() {
    names.clear();
    RelationshipStore.getFriendIDs().forEach(track);
}
let active = false;
function changed({ user }: any) {
    if (user?.id) queueMicrotask(() => { if (active) track(user.id); });
}

export default definePlugin({
    name: "PrevNames",
    description: "Review previous usernames and display names observed for friends during this session.",
    authors: [{ name: "nightcord", id: 0n }, { name: "HexCord", id: 0n }],
    tags: ["Friends"],
    start() { active = true; seed(); },
    stop() { active = false; names.clear(); },
    flux: {
        LOGOUT() { names.clear(); },
        CONNECTION_OPEN: seed,
        USER_UPDATE: changed,
        GUILD_MEMBER_UPDATE: changed,
        RELATIONSHIP_ADD({ relationship }) { if (relationship?.id) track(relationship.id); },
        RELATIONSHIP_REMOVE({ relationship }) { names.delete(relationship?.id); },
        PRESENCE_UPDATES({ updates }) { for (const u of updates ?? []) if (u.user?.username) changed(u); }
    },
    contextMenus: { "user-context"(items, { user }) {
        if (!user || !RelationshipStore.isFriend(user.id)) return;
        track(user.id);
        const older = names.get(user.id)?.slice(1) ?? [];
        items.push(<Menu.MenuItem id="hc-prev-names" label={"Previous names · " + older.length} disabled={!older.length}>
            {older.map((label, i) => <Menu.MenuItem key={i} id={"hc-old-name-" + i} disabled label={label}/>)}
        </Menu.MenuItem>);
    } }
});
