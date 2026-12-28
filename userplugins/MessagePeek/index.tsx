/*
 * Equicord adaptation for HexCord
 * Copyright (c) 2026 Vendicated and contributors
 * SPDX-License-Identifier: GPL-3.0-or-later
 */
import { definePluginSettings } from "@api/Settings";
import { MessageStore, RelationshipStore, UserGuildSettingsStore, useStateFromStores } from "@webpack/common";
import definePlugin, { OptionType } from "@utils/types";

const settings = definePluginSettings({
    hideMuted: { type: OptionType.BOOLEAN, description: "Hide previews for muted conversations", default: true },
    preview: { type: OptionType.BOOLEAN, description: "Display a short preview next to the time", default: true }
});
export function preview(id: string) {
    if (settings.store.hideMuted && UserGuildSettingsStore.isGuildOrCategoryOrChannelMuted(null, id)) return null;
    const message = MessageStore.getLastMessage(id);
    if (!message || RelationshipStore.isBlocked(message.author.id)) return null;
    const time = new Date(Number(message.timestamp));
    if (!Number.isFinite(time.getTime())) return null;
    const stamp = time.toDateString() === new Date().toDateString()
        ? time.toLocaleTimeString([], { hour: "2-digit", minute: "2-digit" }) : time.toLocaleDateString();
    const text = message.content?.replace(/\|\|[\s\S]*?\|\|/g, "…").replace(/\s+/g, " ").slice(0, 60) || "Media";
    return settings.store.preview ? stamp + " · " + text : stamp;
}
function Preview({ id }: { id: string; }) {
    const label = useStateFromStores([MessageStore, RelationshipStore, UserGuildSettingsStore], () => preview(id));
    return label ? <span title={label} style={{ maxWidth: 94, fontSize: 11, whiteSpace: "nowrap", textOverflow: "ellipsis", overflow: "hidden", color: "var(--text-muted)" }}>{label}</span> : null;
}

export default definePlugin({
    name: "MessagePeek",
    description: "Preview the most recent cached DM and timestamp beside a conversation. Optionally skip muted chats.",
    authors: [{ name: "prism", id: 0n }, { name: "justjxke", id: 0n }],
    tags: ["Utility", "Shortcuts"],
    settings,
    dependencies: ["MemberListDecoratorsAPI"],
    renderMemberListDecorator: ({ type, channel }) => type === "dm" && channel ? <Preview id={channel.id} /> : null
});
