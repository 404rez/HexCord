// SPDX-License-Identifier: GPL-3.0-or-later
// Based on Equicord / AtSomeone by Joona. Copyright 2024–2026 Vendicated and contributors.
import { ChatBarButton } from "@api/ChatButtons";
import { definePluginSettings } from "@api/Settings";
import { insertTextIntoChatInputBox } from "@utils/discord";
import definePlugin, { OptionType } from "@utils/types";
import { MessageStore, RelationshipStore, SelectedChannelStore, showToast, UserStore } from "@webpack/common";

const settings = definePluginSettings({
    friendsOnly: { type: OptionType.BOOLEAN, description: "Choose only friends in this channel.", default: false }
});

function pick(channelId: string) {
    if (channelId !== SelectedChannelStore.getChannelId()) return;
    const ids = new Set<string>();
    const me = UserStore.getCurrentUser()?.id;
    for (const { author } of MessageStore.getMessages(channelId)?._array?.slice(-100) ?? []) {
        if (!author || author.bot || author.id === me || RelationshipStore.isBlocked(author.id)) continue;
        if (!settings.store.friendsOnly || RelationshipStore.isFriend(author.id)) ids.add(author.id);
    }
    if (!ids.size) return showToast({ text: "No eligible recent participants." });
    insertTextIntoChatInputBox("<@" + [...ids][Math.floor(Math.random() * ids.size)] + "> ");
}

function Icon() {
    return <span aria-hidden="true">@?</span>;
}

export default definePlugin({
    name: "AtSomeone",
    description: "Insert one random recent participant as a draft mention from the composer.",
    authors: [{ name: "Joona", id: 0n }],
    tags: ["Chat", "Fun"],
    dependencies: ["ChatInputButtonAPI"],
    settings,
    chatBarButton: {
        icon: Icon,
        render({ isMainChat, channel }) {
            return isMainChat ? <ChatBarButton tooltip="Insert a random mention" onClick={() => pick(channel.id)}><Icon /></ChatBarButton> : null;
        }
    }
});
