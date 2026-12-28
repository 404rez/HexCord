// SPDX-License-Identifier: GPL-3.0-or-later
// Based on Illegalcord / TypingFriends by Xylen. Copyright 2024–2026 Vendicated and contributors.
import { definePluginSettings } from "@api/Settings";
import definePlugin, { OptionType } from "@utils/types";
import { ChannelStore, RelationshipStore, UserStore, useEffect, useState } from "@webpack/common";

const settings = definePluginSettings({
    timeout: { type: OptionType.NUMBER, description: "Clear typing after this many seconds (2–12).", default: 8 },
    dms: { type: OptionType.BOOLEAN, description: "Include direct messages.", default: true }
});
const timers = new Map<string, { channel: string; timeout: ReturnType<typeof setTimeout>; }>();
const listeners = new Set<() => void>();
function clear(id: string) {
    clearTimeout(timers.get(id)?.timeout);
    if (timers.delete(id)) listeners.forEach(fn => fn());
}
function Icon() { return <span>•••</span>; }
function Indicator() {
    const [, redraw] = useState(0);
    useEffect(() => {
        const update = () => redraw(n => n + 1);
        listeners.add(update);
        return () => { listeners.delete(update); };
    }, []);
    const labels = [...timers].filter(([id]) => RelationshipStore.isFriend(id)).map(([id, { channel }]) => {
        const user = UserStore.getUser(id);
        const place = ChannelStore.getChannel(channel);
        if (!user || !place) return "";
        return user.username + (place.guild_id ? " in #" + place.name : " in DMs");
    }).filter(Boolean);
    return labels.length ? <span role="status" title={labels.join(", ")} style={{ alignSelf: "center", whiteSpace: "nowrap", fontSize: 12 }}>
        {labels.length} typing…
    </span> : null;
}

export default definePlugin({
    name: "TypingFriends",
    description: "See friends currently typing in channels on a composer indicator.",
    authors: [{ name: "Xylen", id: 0n }],
    tags: ["Chat", "Friends"],
    dependencies: ["ChatInputButtonAPI"],
    settings,
    chatBarButton: { icon: Icon, render: ({ isMainChat }) => isMainChat ? <Indicator /> : null },
    flux: {
        TYPING_START({ channelId, userId }) {
            const channel = ChannelStore.getChannel(channelId);
            if (!channel || !RelationshipStore.isFriend(userId) || (!settings.store.dms && !channel.guild_id)) return;
            clearTimeout(timers.get(userId)?.timeout);
            const delay = Math.min(12, Math.max(2, settings.store.timeout)) * 1000;
            timers.set(userId, { channel: channelId, timeout: setTimeout(() => clear(userId), delay) });
            listeners.forEach(fn => fn());
        },
        TYPING_STOP({ userId, channelId }) { if (timers.get(userId)?.channel === channelId) clear(userId); },
        MESSAGE_CREATE({ message }) { if (message && timers.get(message.author?.id)?.channel === message.channel_id) clear(message.author.id); }
    },
    stop() {
        timers.forEach(entry => clearTimeout(entry.timeout));
        timers.clear();
        listeners.clear();
    }
});
