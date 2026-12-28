/*
 * Vencord, a Discord client mod
 * Copyright (c) 2025 Vendicated and contributors
 * SPDX-License-Identifier: GPL-3.0-or-later
 */
// HexCord adaptation of Equicord Dragify.
import definePlugin, { OptionType } from "@utils/types";
import { SelectedChannelStore, UserStore, ChannelStore } from "@webpack/common";
import { definePluginSettings } from "@api/Settings";
import { insertTextIntoChatInputBox } from "@utils/discord";
const settings = definePluginSettings({
    users: { type: OptionType.BOOLEAN, default: true, description: "Insert mentions for users instead of IDs" },
    channels: { type: OptionType.BOOLEAN, default: true, description: "Insert mentions for channels instead of IDs" }
});
let pending: { text: string; room: string; } | undefined;
function clear() { pending = undefined; }
function start(event: DragEvent) {
    clear();
    const el = event.target;
    if (!(el instanceof Element) || el.closest("[contenteditable]")) return;
    const user = el.closest("img")?.getAttribute("src")?.match(/\/avatars\/(\d+)\//)?.[1];
    const channel = el.closest("a")?.getAttribute("href")?.match(/^\/channels\/\d+\/(\d+)$/)?.[1];
    const room = SelectedChannelStore.getChannelId();
    if (!room) return;
    if (user && UserStore.getUser(user)) pending = { room, text: settings.store.users ? "<@" + user + ">" : user };
    else if (channel && ChannelStore.getChannel(channel)) pending = { room, text: settings.store.channels ? "<#" + channel + ">" : channel };
}
function over(event: DragEvent) {
    if (!pending || pending.room !== SelectedChannelStore.getChannelId() || !(event.target instanceof Element) ||
        !event.target.closest('[data-slate-editor="true"]') || event.dataTransfer?.types.includes("Files")) return;
    event.preventDefault();
    event.stopPropagation();
    if (event.type === "drop") {
        const { text } = pending;
        clear();
        insertTextIntoChatInputBox(text + " ");
    }
}

export default definePlugin({
    name: "Dragify",
    description: "Drag user avatars or server channels into the composer to insert a mention or ID as a draft.",
    authors: [{ name: "justjxke", id: 0n }, { name: "HexCord", id: 0n }],
    tags: ["Chat"],
    settings,
    start() {
        document.addEventListener("dragstart", start, true);
        document.addEventListener("dragover", over, true);
        document.addEventListener("drop", over, true);
        document.addEventListener("dragend", clear, true);
    },
    stop() {
        document.removeEventListener("dragstart", start, true);
        document.removeEventListener("dragover", over, true);
        document.removeEventListener("drop", over, true);
        document.removeEventListener("dragend", clear, true);
        clear();
    }
});
