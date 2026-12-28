/*
 * Equicord adaptation for HexCord
 * Copyright (c) 2024 Vendicated and contributors
 * SPDX-License-Identifier: GPL-3.0-or-later
 */
import { Button } from "@components/Button";
import { ChannelStore, GuildStore, UserStore } from "@webpack/common";
import { shelf } from "../SavedMessages/local";
import definePlugin from "@utils/types";

const contacts = shelf("hc-contacts", "Communication history", 1000);
export function remember(message: any) {
    if (!message?.author?.id || message.author.id !== UserStore.getCurrentUser()?.id) return;
    const c = ChannelStore.getChannel(message.channel_id);
    if (!c) return;
    const id = c.guild_id || c.id;
    const names = c.guild_id ? GuildStore.getGuild(c.guild_id)?.name : c.recipients.map(id => UserStore.getUser(id)?.username || id).join(", ");
    return contacts.write(id, { id, label: names || c.name || id, text: id + " · " + new Date().toLocaleString(),
        path: "/channels/" + (c.guild_id || "@me") + "/" + c.id });
}

export default definePlugin({
    name: "IRememberYou",
    description: "Keep a searchable local history of contacts and servers you send messages to, without storing message text.",
    authors: [{ name: "zoodogood", id: 0n }, { name: "keircn", id: 0n }, { name: "tt", id: 0n }],
    tags: ["Utility", "Servers"],
    flux: { MESSAGE_CREATE({ message, optimistic }) { if (!optimistic) void remember(message); } },
    toolboxActions: { "Communication history": contacts.open },
    settingsAboutComponent: () => <Button onClick={contacts.open}>Communication history</Button>,
    stop: contacts.stop
});
