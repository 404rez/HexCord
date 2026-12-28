/*
 * Vencord, a Discord client mod
 * Copyright (c) 2026 Vendicated and contributors
 * SPDX-License-Identifier: GPL-3.0-or-later
 */




import definePlugin from "@utils/types";
import type { ReactionEmoji } from "@vencord/discord-types";

interface ReactionEvent {
    optimistic?: boolean;
    channelId: string;
    messageId: string;
    userId: string;
    emoji: ReactionEmoji;
}

interface ReactionUserRowProps {
    user?: {
        id: string;
        username?: string;
        globalName?: string;
        global_name?: string;
        displayName?: string;
    };
    channelId?: string;
    messageId?: string;
    message?: {
        id: string;
        channel_id?: string;
        channelId?: string;
    };
    emoji?: ReactionEmoji;
    reaction?: {
        emoji?: ReactionEmoji;
    };
}

const MAX_TIMESTAMPS = 2000;

const timestamps = new Map<string, number>();
const formatter = new Intl.DateTimeFormat(undefined, {
    dateStyle: "medium",
    timeStyle: "medium"
});

function getEmojiKey(emoji: ReactionEmoji) {
    return `${emoji.name}:${emoji.id ?? ""}`;
}

function getKey(channelId: string, messageId: string, userId: string, emoji: ReactionEmoji) {
    return `${channelId}:${messageId}:${userId}:${getEmojiKey(emoji)}`;
}

function rememberTimestamp(channelId: string, messageId: string, userId: string, emoji: ReactionEmoji) {
    timestamps.set(getKey(channelId, messageId, userId, emoji), Date.now());

    if (timestamps.size <= MAX_TIMESTAMPS) return;

    const oldestKey = timestamps.keys().next().value;
    if (oldestKey) timestamps.delete(oldestKey);
}

function getTimestamp(props: ReactionUserRowProps) {
    const userId = props.user?.id;
    const channelId = props.channelId ?? props.message?.channel_id ?? props.message?.channelId;
    const messageId = props.messageId ?? props.message?.id;
    const emoji = props.emoji ?? props.reaction?.emoji;
    if (!userId || !channelId || !messageId || !emoji) return;

    const timestamp = timestamps.get(getKey(channelId, messageId, userId, emoji));
    return timestamp ? formatter.format(timestamp) : undefined;
}

function ReactionName(props: ReactionUserRowProps) {
    const timestamp = getTimestamp(props);
    const { user } = props;
    if (!user || !timestamp) return null;

    const name = user.displayName ?? user.globalName ?? user.global_name ?? user.username;
    if (!name) return null;

    return (
        <div style={{ display: "flex", flexDirection: "column" }}>
            <span>{name}</span>
            {timestamp ? <span style={{ fontSize: 12, color: "var(--text-muted)" }}>
                {user.username ?? user.id} at {timestamp}
            </span> : null}
        </div>
    );
}

// Adapted for HexCord from Equicord / src/equicordplugins/reactionTimestamps/index.tsx
export default definePlugin({
    name: "ReactionTimestamps",
    description: "Show when individual reactions were observed during this session.",
    authors: [{ name: "Kurt", id: 0n }],
    tags: ["Reactions", "Chat"],

    patches: [
        {
            find: ".MESSAGE,userId:",
            replacement: {
                match: /(?<=Child,{className:\i\.\i,children:)/,
                replace: "$self.renderReactionName(arguments[0])??"
            }
        }
    ],

    flux: {
        LOGOUT() { timestamps.clear(); },
        MESSAGE_REACTION_ADD(event: ReactionEvent) {
            if (!event.emoji || event.optimistic) return;

            rememberTimestamp(event.channelId, event.messageId, event.userId, event.emoji);
        },

        MESSAGE_REACTION_REMOVE(event: ReactionEvent) {
            if (!event.emoji) return;
            timestamps.delete(getKey(event.channelId, event.messageId, event.userId, event.emoji));
        }
    },

    renderReactionName: ReactionName,

    stop() {
        timestamps.clear();
    }
});
