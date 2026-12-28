/*
 * nightcord adaptation for HexCord
 * Copyright (c) 2026 Vendicated and contributors
 * SPDX-License-Identifier: GPL-3.0-or-later
 */
import { TopRightArrow } from "@components/Icons";
import { openPrivateChannel } from "@utils/discord";
import { RelationshipStore, UserStore } from "@webpack/common";
import definePlugin from "@utils/types";



export default definePlugin({
    name: "QuickDM",
    description: "Open a direct conversation with a message author from the message hover toolbar.",
    authors: [{ name: "Nightcord", id: 0n }],
    tags: ["Utility", "Shortcuts"],
    dependencies: ["MessagePopoverAPI"],
    messagePopoverButton: {
        icon: TopRightArrow,
        render(message) {
            const id = message.author?.id;
            if (!id || id === UserStore.getCurrentUser()?.id || message.webhookId || RelationshipStore.isBlocked(id)) return null;
            return { icon: TopRightArrow, label: "Open direct message", onClick: () => openPrivateChannel(id) };
        }
    }
});
