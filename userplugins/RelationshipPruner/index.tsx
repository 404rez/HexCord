/*
 * TestCord adaptation for HexCord
 * Copyright (c) 2024 Vendicated and contributors
 * SPDX-License-Identifier: GPL-3.0-or-later
 */
import { Button } from "@components/Button";
import { review } from "../ServerPruner/review";
import { GuildMemberStore, GuildStore, RelationshipStore, RestAPI, UserStore } from "@webpack/common";
import definePlugin from "@utils/types";

export function friends() {
    const guilds = Object.keys(GuildStore.getGuilds());
    return RelationshipStore.getFriendIDs().map(id => ({
        id, label: UserStore.getUser(id)?.username || id,
        since: Date.parse(RelationshipStore.getSince(id)),
        shared: guilds.filter(g => !!GuildMemberStore.getMember(g, id)).length
    })).sort((a, b) => a.shared - b.shared || a.since - b.since)
        .map(f => ({ id: f.id, label: f.label, detail: f.shared + " shared servers in cache · Friends since " + (f.since ? new Date(f.since).toLocaleDateString() : "unknown") }));
}
const dialog = review("hc-prune-friends", "Review friendships", "Remove friend", friends, async id => {
    if (!RelationshipStore.isFriend(id)) throw Error();
    await RestAPI.del({ url: "/users/@me/relationships/" + id });
});

export default definePlugin({
    name: "RelationshipPruner",
    description: "Review friendships by age and shared servers, then individually confirm removals.",
    authors: [{ name: "Samwich", id: 0n }, { name: "x2b", id: 0n }],
    tags: ["Utility", "Servers"],
    toolboxActions: { "Review friendships": dialog.open },
    settingsAboutComponent: () => <Button onClick={dialog.open}>Review friendships</Button>,

    stop: dialog.stop
});
