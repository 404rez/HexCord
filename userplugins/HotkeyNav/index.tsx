/*
 * TestCord adaptation for HexCord
 * Copyright (c) 2026 Vendicated and contributors
 * SPDX-License-Identifier: GPL-3.0-or-later
 */
import { definePluginSettings } from "@api/Settings";
import { ChannelRouter, ChannelStore, NavigationRouter, PermissionsBits, PermissionStore, PrivateChannelSortStore, ReadStateStore, SortedGuildStore, showToast } from "@webpack/common";
import definePlugin, { OptionType } from "@utils/types";

const settings = definePluginSettings({
    dm: { type: OptionType.BOOLEAN, description: "Alt+Shift and number for a DM", default: true },
    server: { type: OptionType.BOOLEAN, description: "Ctrl+Alt and number for a server", default: true },
    mentions: { type: OptionType.BOOLEAN, description: "Ctrl+Shift and number for unread mentions", default: true }
});
function key(e: KeyboardEvent) {
    if (e.defaultPrevented || e.repeat || e.isComposing || e.metaKey || !/^Digit[1-9]$/.test(e.code)
        || document.activeElement?.closest('input, textarea, [role="textbox"], [contenteditable="true"]')
        || document.querySelector('[role="dialog"]') || e.getModifierState("AltGraph")) return;
    const index = Number(e.code.slice(-1)) - 1;
    const { dm, server, mentions } = settings.store;
    let id: string | undefined;
    if (dm && !e.ctrlKey && e.altKey && e.shiftKey) id = PrivateChannelSortStore.getPrivateChannelIds()[index];
    else if (server && e.ctrlKey && e.altKey && !e.shiftKey) {
        const guild = SortedGuildStore.getFlattenedGuildIds()[index];
        if (!guild) return;
        e.preventDefault();
        NavigationRouter.transitionToGuild(guild);
        return;
    } else if (mentions && e.ctrlKey && !e.altKey && e.shiftKey) {
        const ids = new Set([...PrivateChannelSortStore.getPrivateChannelIds(), ...ChannelStore.getChannelIds()]);
        id = [...ids].filter(cid => {
            if (!ReadStateStore.getMentionCount(cid)) return false;
            const channel = ChannelStore.getChannel(cid);
            return channel && (!channel.guild_id || PermissionStore.can(PermissionsBits.VIEW_CHANNEL, channel));
        })[index];
        if (!id) showToast({ text: "No unread mention at this position." });
    }
    if (!id) return;
    e.preventDefault();
    ChannelRouter.transitionToChannel(id);
}

export default definePlugin({
    name: "HotkeyNav",
    description: "Use Alt+Shift+1–9 for DMs, Ctrl+Alt+1–9 for servers or Ctrl+Shift+1–9 for mention channels.",
    authors: [{ name: "kamaras", id: 0n }],
    tags: ["Utility", "Shortcuts"],
    settings,
    start() { window.addEventListener("keydown", key); },
    stop() { window.removeEventListener("keydown", key); }
});
