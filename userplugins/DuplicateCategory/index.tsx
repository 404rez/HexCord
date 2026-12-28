/*
 * Equicord adaptation for HexCord
 * Copyright (c) 2026 Vendicated and contributors
 * SPDX-License-Identifier: GPL-3.0-or-later
 */
import type { Channel } from "@vencord/discord-types";
import { ChannelStore, Constants, GuildStore, Menu, PermissionsBits, PermissionStore, RestAPI } from "@webpack/common";
import { reviewDialog } from "./review";
import definePlugin from "@utils/types";

const dialog = reviewDialog("hc-duplicate-category");
export function payload(source: Channel, name: string, copy: boolean) {
    return {
        name, type: 4,
        permission_overwrites: copy ? Object.values(source.permissionOverwrites ?? {}).map(item => ({
            id: item.id, type: item.type, allow: String(item.allow), deny: String(item.deny)
        })) : []
    };
}
function canCopy(channel?: Channel) {
    return !!channel && channel.type === 4 && PermissionStore.can(PermissionsBits.MANAGE_CHANNELS, channel);
}
function menu(children: any[], { channel }: { channel: Channel; }) {
    if (!canCopy(channel) || children.some(item => item?.props?.id === "hc-duplicate-category")) return;
    children.push(<Menu.MenuItem id="hc-duplicate-category" label="Duplicate category…" action={() => dialog.open({
        title: "Duplicate category",
        destination: GuildStore.getGuild(channel.guild_id)?.name ?? channel.guild_id,
        initial: channel.name,
        summary: "Creates an empty category. The original has " + Object.keys(channel.permissionOverwrites ?? {}).length + " permission overrides. Without them the new category uses server defaults.",
        async submit(name, copy) {
            const live = ChannelStore.getChannel(channel.id);
            if (!canCopy(live) || live.guild_id !== channel.guild_id) throw Error();
            await RestAPI.post({ url: Constants.Endpoints.GUILD_CHANNELS(live.guild_id), body: payload(live, name, copy) });
        }
    })} />);
}

export default definePlugin({
    name: "DuplicateCategory",
    description: "Create a server category with optional copies of its permission overrides. Review and confirm before creating.",
    authors: [{ name: "lethied", id: 0n }],
    tags: ["Utility", "Servers"],
    contextMenus: { "channel-context": menu, "channel-category-context": menu },
    stop: dialog.stop
});
