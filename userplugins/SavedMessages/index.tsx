/*
 * nightcord adaptation for HexCord
 * Copyright (c) 2026 Vendicated and contributors
 * SPDX-License-Identifier: GPL-3.0-or-later
 */
import { Button } from "@components/Button";
import { ChannelStore, Menu, showToast } from "@webpack/common";
import { shelf } from "./local";
import definePlugin from "@utils/types";

const inbox = shelf("hc-self-chat", "Saved messages", 500, true);

export default definePlugin({
    name: "SavedMessages",
    description: "Keep a local self-chat with typed notes and forwarded message text. Search, jump and remove entries.",
    authors: [{ name: "Nightcord", id: 0n }],
    tags: ["Utility", "Servers"],
    toolboxActions: { "Saved messages": inbox.open },
    settingsAboutComponent: () => <Button onClick={inbox.open}>Saved messages</Button>,
    contextMenus: { message(items, { message }) {
        if (!message?.content) return;
        items.push(<Menu.MenuItem id="hc-save-self" label="Forward text to saved messages" action={async () => {
            const guild = ChannelStore.getChannel(message.channel_id)?.guild_id || "@me";
            const result = await inbox.write(message.id, {
                id: message.id, label: message.author.username + " · " + new Date().toLocaleString(),
                text: message.content, path: "/channels/" + guild + "/" + message.channel_id + "/" + message.id
            });
            if (result) showToast({ text: "Saved on this device." });
        }} />);
    } },
    stop: inbox.stop
});
