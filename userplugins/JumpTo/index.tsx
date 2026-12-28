/*
 * Vencord, a Discord client mod
 * Copyright (c) 2024 Vendicated and contributors
 * SPDX-License-Identifier: GPL-3.0-or-later
 */
import { NavContextMenuPatchCallback } from "@api/ContextMenu";
import definePlugin from "@utils/types";
import type { Channel, Message } from "@vencord/discord-types";
import { ChannelStore, Constants, Menu, NavigationRouter, RestAPI, SelectedChannelStore, showToast, UserStore } from "@webpack/common";

let request = 0;
async function jump(channel: Channel, first: boolean, author?: string) {
    const current = ++request;
    const account = UserStore.getCurrentUser()?.id;
    const active = () => current === request && account === UserStore.getCurrentUser()?.id;
    const { id, guild_id } = channel;
    try {
        let target: string | undefined;
        if (author && guild_id) {
            const result = await RestAPI.get({
                url: Constants.Endpoints.SEARCH_GUILD(guild_id),
                query: { author_id: author, channel_id: id, sort_by: "timestamp", sort_order: first ? "asc" : "desc" }
            });
            target = result.body?.messages?.flat().find((m: Message & { hit?: boolean; }) =>
                m.hit !== false && m.channel_id === id && m.author?.id === author)?.id;
        } else {
            const result = await RestAPI.get({
                url: Constants.Endpoints.MESSAGES(id), query: first ? { limit: 1, after: "0" } : { limit: 1 }
            });
            target = result.body?.[0]?.id;
        }
        if (!active()) return;
        if (!target) return showToast({ text: "No matching message found. Search may still be indexing.", variant: "critical" });
        NavigationRouter.transitionTo(`/channels/${guild_id || "@me"}/${id}/${target}`);
    } catch {
        if (active()) showToast({ text: "Could not load messages for this channel.", variant: "critical" });
    }
}

const channelMenu: NavContextMenuPatchCallback = (children, { channel, thread }: { channel?: Channel; thread?: Channel; }) => {
    const selected = SelectedChannelStore.getChannelId();
    const child = selected && ChannelStore.getChannel(selected);
    const target = thread ?? (channel?.isForumLikeChannel?.() ? (child && child.parent_id === channel.id ? child : null) : channel);
    if (!target || target.type === 4) return;
    children.push(
        <Menu.MenuItem id="hc-jump-first" label="Jump to first message" action={() => jump(target, true)} />,
        <Menu.MenuItem id="hc-jump-last" label="Jump to latest message" action={() => jump(target, false)} />
    );
};

const messageMenu: NavContextMenuPatchCallback = (children, { message }: { message?: Message; }) => {
    const channel = message && ChannelStore.getChannel(message.channel_id);
    if (!channel?.guild_id || !message?.author?.id) return;
    children.push(
        <Menu.MenuItem id="hc-author-first" label="First message by this author here" action={() => jump(channel, true, message.author.id)} />,
        <Menu.MenuItem id="hc-author-last" label="Latest message by this author here" action={() => jump(channel, false, message.author.id)} />
    );
};

export default definePlugin({
    name: "JumpTo",
    description: "Jump to first or latest messages via channel menus, or search by author via server message menus.",
    tags: ["Chat", "Utility"],
    authors: [{ name: "Samwich", id: 0n }, { name: "thororen", id: 0n }],
    contextMenus: {
        "channel-context": channelMenu,
        "gdm-context": channelMenu,
        "thread-context": channelMenu,
        "user-context": (children, props) => { if (props.channel?.isPrivate?.()) channelMenu(children, props); },
        message: messageMenu
    },
    stop() { request++; }
});
