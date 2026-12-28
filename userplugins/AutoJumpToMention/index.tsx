/*
 * TestCord adaptation for HexCord
 * Copyright (c) 2026 Vendicated and contributors
 * SPDX-License-Identifier: GPL-3.0-or-later
 */
import { isPluginEnabled, plugins } from "@api/PluginManager";
import { ChannelStore, DraftStore, DraftType, NavigationRouter, RelationshipStore, SelectedChannelStore, UserGuildSettingsStore, UserStore } from "@webpack/common";
import definePlugin from "@utils/types";

let last = 0;

export default definePlugin({
    name: "AutoJumpToMention",
    description: "Jump to direct mentions while Discord is focused and the composer is idle. Excludes muted channels and blocked senders.",
    authors: [{ name: "SirPhantom89", id: 0n }],
    tags: ["Utility", "Shortcuts"],
    flux: {
        MESSAGE_CREATE({ message, optimistic }) {
            const self = UserStore.getCurrentUser()?.id;
            if (!self || !message?.author || optimistic || message.author.id === self || message.author.bot
                || !message.mentions?.some(user => (typeof user === "string" ? user : user.id) === self) || !document.hasFocus()
                || Date.now() - last < 10000 || RelationshipStore.isBlocked(message.author.id)) return;
            if (isPluginEnabled("AutoJumpToMessage") && plugins.AutoJumpToMessage.settings?.store.onlyWhenUnfocused === false) return;
            const channel = ChannelStore.getChannel(message.channel_id);
            const current = SelectedChannelStore.getChannelId();
            if (!channel || current === channel.id || UserGuildSettingsStore.isGuildOrCategoryOrChannelMuted(channel.guild_id ?? null, channel.id)
                || document.querySelector('[role="dialog"]') || document.activeElement?.closest('input, textarea, [contenteditable="true"]')
                || current && DraftStore.getDraft(current, DraftType.ChannelMessage)) return;
            last = Date.now();
            NavigationRouter.transitionTo("/channels/" + (channel.guild_id || "@me") + "/" + channel.id + "/" + message.id);
        }
    },
    stop() { last = 0; }
});
