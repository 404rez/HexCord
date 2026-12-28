/*
 * TestCord adaptation for HexCord
 * Copyright (c) 2024 Vendicated and contributors
 * SPDX-License-Identifier: GPL-3.0-or-later
 */
import { Button } from "@components/Button";
import { review } from "./review";
import { GuildStore, GuildMemberStore, Menu, RestAPI, UserStore } from "@webpack/common";
import definePlugin from "@utils/types";

export function servers() {
    const owner = UserStore.getCurrentUser()?.id;
    return Object.values(GuildStore.getGuilds()).filter(g => g.ownerId !== owner)
        .sort((a, b) => Number(a.joinedAt) - Number(b.joinedAt))
        .map(g => ({ id: g.id, label: g.name, detail: "Joined " + (g.joinedAt ? new Date(g.joinedAt).toLocaleDateString() : "unknown") + " · " + GuildMemberStore.getMembers(g.id).length + " cached members. Leaving may require a new invite." }));
}
const dialog = review("hc-server-pruner", "Review server memberships", "Leave server", servers,
    async id => { await RestAPI.del({ url: "/users/@me/guilds/" + id, body: { lurking: false } }); });

export default definePlugin({
    name: "ServerPruner",
    description: "Review joined servers by membership date and size, then confirm individual departures.",
    authors: [{ name: "Samwich", id: 0n }, { name: "x2b", id: 0n }],
    tags: ["Utility", "Servers"],
    toolboxActions: { "Review server memberships": dialog.open },
    settingsAboutComponent: () => <Button onClick={dialog.open}>Review server memberships</Button>,
    contextMenus: { "guild-context"(items, { guild }) {
        if (guild) items.push(<Menu.MenuItem id="hc-review-servers" label="Review memberships" action={dialog.open} />);
    } },
    stop: dialog.stop
});
