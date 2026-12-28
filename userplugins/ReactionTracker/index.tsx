// SPDX-License-Identifier: GPL-3.0-or-later
// Based on TestCord / ReactionTracker by x2b. Copyright 2024–2026 Vendicated and contributors.
import { ApplicationCommandInputType, sendBotMessage } from "@api/Commands";
import { definePluginSettings } from "@api/Settings";
import definePlugin, { OptionType } from "@utils/types";
import { MessageStore, showToast, UserStore } from "@webpack/common";

const settings = definePluginSettings({
    filter: { type: OptionType.STRING, description: "Track emoji names containing this text. Leave empty for all.", default: "" },
    alerts: { type: OptionType.BOOLEAN, description: "Batch in-app reaction alerts.", default: false },
    delay: { type: OptionType.NUMBER, description: "Seconds per alert batch (5–300).", default: 15 },
    ignoreSelf: { type: OptionType.BOOLEAN, description: "Exclude your own reactions.", default: true }
});

interface Event {
    messageId: string; channelId: string; userId: string; optimistic?: boolean;
    emoji: { name: string; id?: string; };
}

const tracked = new Map<string, { channel: string; emoji: string; }>();
const pending = new Set<string>();
let timer: ReturnType<typeof setTimeout> | undefined;
const key = (e: Event) => [e.channelId, e.messageId, e.userId, e.emoji.id ?? e.emoji.name].join(":");

function reset() {
    clearTimeout(timer);
    timer = undefined;
    tracked.clear();
    pending.clear();
}

export default definePlugin({
    name: "ReactionTracker",
    description: "Track reactions on your messages this session and optionally batch alerts.",
    authors: [{ name: "x2b", id: 0n }],
    tags: ["Reactions", "Chat"],
    settings,
    dependencies: ["CommandsAPI"],
    commands: [{
        name: "reactionstats",
        description: "Show session counts for reactions on your messages in this channel.",
        inputType: ApplicationCommandInputType.BUILT_IN,
        options: [],
        execute(_, ctx) {
            const counts = new Map<string, number>();
            for (const { channel, emoji } of tracked.values())
                if (channel === ctx.channel.id) counts.set(emoji, (counts.get(emoji) ?? 0) + 1);
            const text = [...counts].sort((a, b) => b[1] - a[1]).slice(0, 20).map(([name, count]) => name + " × " + count);
            sendBotMessage(ctx.channel.id, { content: text.join("\n") || "No matching reactions this session." });
        }
    }],
    flux: {
        LOGOUT: reset,
        MESSAGE_REACTION_ADD(e: Event) {
            const me = UserStore.getCurrentUser()?.id;
            if (!me || e.optimistic || !e.emoji?.name || settings.store.ignoreSelf && me === e.userId
                || !e.emoji.name.includes(settings.store.filter)
                || MessageStore.getMessage(e.channelId, e.messageId)?.author.id !== me) return;
            const id = key(e);
            if (tracked.has(id)) return;
            if (tracked.size >= 2000) {
                const oldest = tracked.keys().next().value!;
                tracked.delete(oldest);
                pending.delete(oldest);
            }
            tracked.set(id, { channel: e.channelId, emoji: e.emoji.name });
            if (!settings.store.alerts) return;
            pending.add(id);
            timer ??= setTimeout(() => {
                if (pending.size && settings.store.alerts) showToast({ text: "Reactions received: " + pending.size });
                timer = undefined;
                pending.clear();
            }, 1000 * Math.min(300, Math.max(5, settings.store.delay)));
        },
        MESSAGE_REACTION_REMOVE(e: Event) {
            if (!e.optimistic && e.emoji) {
                tracked.delete(key(e));
                pending.delete(key(e));
            }
        }
    },
    stop: reset
});
