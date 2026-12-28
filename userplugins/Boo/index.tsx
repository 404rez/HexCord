// SPDX-License-Identifier: GPL-3.0-or-later
// Based on OpenCord / Boo by x2b. Copyright 2024–2026 Vendicated and contributors.
import { definePluginSettings } from "@api/Settings";
import definePlugin, { OptionType } from "@utils/types";
import { ChannelStore, MessageStore, RelationshipStore, UserStore, useStateFromStores } from "@webpack/common";

const settings = definePluginSettings({
    friends: { type: OptionType.BOOLEAN, description: "Show only for friends.", default: true }
});

export default definePlugin({
    name: "Boo",
    description: "Show a ghost beside the latest loaded DM when your friend is waiting for a reply.",
    authors: [{ name: "x2b", id: 0n }],
    tags: ["Chat", "Fun"],
    settings,
    dependencies: ["MessageDecorationsAPI"],
    renderMessageDecoration({ message }) {
        const { friends } = settings.use(["friends"]);
        const lastId = useStateFromStores([MessageStore], () => {
            if (!message?.channel_id || !ChannelStore.getChannel(message.channel_id)?.isDM()) return;
            return MessageStore.getLastMessage(message.channel_id)?.id;
        });
        if (!message || !lastId || lastId !== message.id || message.author.bot || message.author.id === UserStore.getCurrentUser()?.id) return null;
        if (friends && !RelationshipStore.isFriend(message.author.id)) return null;
        return <span role="img" aria-label="Awaiting your reply" title="Awaiting your reply">👻</span>;
    }
});
