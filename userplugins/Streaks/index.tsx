// SPDX-License-Identifier: GPL-3.0-or-later
// Based on Equicord / Streaks by Moowi and thororen. Copyright 2024–2026 Vendicated and contributors.
import { definePluginSettings } from "@api/Settings";
import definePlugin, { OptionType } from "@utils/types";
import type { Message } from "@vencord/discord-types";
import { MessageStore, UserStore, useStateFromStores } from "@webpack/common";

const settings = definePluginSettings({
    showSelf: { type: OptionType.BOOLEAN, description: "Also show on your messages.", default: false },
    color: { type: OptionType.STRING, description: "Active streak color.", default: "#e5d6b7" }
});

function day(date: Date) {
    return Date.UTC(date.getFullYear(), date.getMonth(), date.getDate()) / 86400000;
}

// A channel can have many mounted message decorations. Scan the shared history
// only once per change of loaded range, local date or account.
const cache = new WeakMap<Message[], { key: string; count: number; }>();

function streak(messages: Message[], me: string) {
    const today = day(new Date());
    const key = [today, me, messages.length, messages[0]?.id, messages.at(-1)?.id, messages.at(-1)?.state].join(":");
    const previous = cache.get(messages);
    if (previous?.key === key) return previous.count;
    const days = new Map<number, number>();
    for (const m of messages) {
        if (!m.author || m.state === "SENDING" || m.author.bot || (m.type !== 0 && m.type !== 19)) continue;
        const date = day(new Date(Number(m.timestamp)));
        days.set(date, (days.get(date) ?? 0) | (m.author.id === me ? 1 : 2));
    }
    const active = days.get(today) === 3;
    let count = 0;
    for (let d = active ? today : today - 1; days.get(d) === 3; d--) count++;
    const result = active ? count : -count;
    cache.set(messages, { key, count: result });
    return result;
}

function Badge({ id }: { id: string; }) {
    const value = useStateFromStores([MessageStore], () =>
        streak(MessageStore.getMessages(id)?._array ?? [], UserStore.getCurrentUser()?.id), [id]);
    const days = Math.abs(value);
    return days ? <span style={{ color: value > 0 ? settings.store.color : "var(--text-muted)", fontSize: 12 }}
        title={value > 0 ? "Both messaged today · loaded history" : "Exchange messages today to continue · loaded history"}>
        {days}d
    </span> : null;
}

export default definePlugin({
    name: "Streaks",
    description: "Show consecutive days of two-way messages in loaded direct message history.",
    authors: [{ name: "Moowi and thororen", id: 0n }],
    tags: ["Chat", "Friends"],
    dependencies: ["MessageDecorationsAPI"],
    settings,
    renderMessageDecoration({ message, channel }) {
        if (!channel?.isDM() || !settings.store.showSelf && message.author.id === UserStore.getCurrentUser()?.id) return null;
        return <Badge id={channel.id} />;
    }
});
