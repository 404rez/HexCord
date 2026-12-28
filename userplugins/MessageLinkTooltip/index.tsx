/*
 * Vencord, a Discord client mod
 * Copyright (c) 2025 Vendicated and contributors
 * SPDX-License-Identifier: GPL-3.0-or-later
 */

import { definePluginSettings } from "@api/Settings";
import definePlugin, { OptionType } from "@utils/types";
import { ChannelStore, MessageStore, PermissionsBits, PermissionStore, RelationshipStore, Tooltip } from "@webpack/common";
import type { ComponentType, MouseEvent } from "react";

const settings = definePluginSettings({
    onLink: {
        description: "Show tooltip when hovering over message links",
        type: OptionType.BOOLEAN,
        default: true,
        restartNeeded: true,
    },
    onReply: {
        description: "Show tooltip when hovering over message replies",
        type: OptionType.BOOLEAN,
        default: true,
        restartNeeded: true,
    },
    onForward: {
        description: "Show tooltip when hovering over forwarded messages",
        type: OptionType.BOOLEAN,
        default: true,
        restartNeeded: true,
    },
    length: {
        type: OptionType.NUMBER,
        description: "Maximum preview characters (40–500).",
        default: 180
    }
});

// Adapted for HexCord from Equicord / src/equicordplugins/messageLinkTooltip/index.tsx
export default definePlugin({
    name: "MessageLinkTooltip",
    description: "Preview cached message links, replies and forwards on hover.",
    tags: ["Appearance", "Chat"],
    authors: [{ name: "Kyuuhachi", id: 0n }],

    settings,

    patches: [
        {
            find: '"channelMention",children:[null',
            replacement: {
                match: /(?<=\.jsxs\)\()(\i\.\i),\{(?=role:"link")/,
                replace: "$self.MentionTooltip,{Component:$1,vcProps:arguments[0],"
            },
            predicate: () => settings.store.onLink,
        },
        {
            find: "#{intl::REPLY_QUOTE_MESSAGE_NOT_LOADED}",
            replacement: {
                // Should match two places
                match: /(\i\.\i),\{(?=className:\i\(\)\(\i\.\i,\i\.\i)/g,
                replace: "$self.ReplyTooltip,{Component:$1,vcProps:arguments[0],"
            },
            predicate: () => settings.store.onReply,
        },
        {
            find: "#{intl::MESSAGE_FORWARDED}",
            replacement: {
                match: /(\i\.\i),\{(?=className:\i\.\i,onClick:\i)/g,
                replace: "$self.ForwardTooltip,{Component:$1,vcProps:arguments[0],"
            },
            predicate: () => settings.store.onForward,
        },
    ],

    MentionTooltip({ Component, vcProps, ...props }: Wrapper) {
        return preview(Component, props, vcProps?.channelId, vcProps?.messageId);
    },
    ReplyTooltip({ Component, vcProps, ...props }: Wrapper) {
        const ref = vcProps?.baseMessage?.messageReference;
        return preview(Component, props, ref?.channel_id, ref?.message_id);
    },
    ForwardTooltip({ Component, vcProps, ...props }: Wrapper) {
        const ref = vcProps?.message?.messageReference;
        return preview(Component, props, ref?.channel_id, ref?.message_id);
    }
});

interface Reference { messageReference?: { channel_id?: string; message_id?: string; }; }
interface Wrapper extends Record<string, any> {
    Component: ComponentType<any>;
    vcProps?: { channelId?: string; messageId?: string; baseMessage?: Reference; message?: Reference; };
}

function preview(Component: ComponentType<any>, props: Record<string, any>, channelId?: string, messageId?: string) {
    const original = <Component {...props} />;
    if (!channelId || !messageId) return original;
    const channel = ChannelStore.getChannel(channelId);
    if (!channel || (channel.guild_id && (!PermissionStore.can(PermissionsBits.VIEW_CHANNEL, channel)
        || !PermissionStore.can(PermissionsBits.READ_MESSAGE_HISTORY, channel)))) return original;
    const message = MessageStore.getMessage(channelId, messageId);
    if (!message?.content || message.blocked || RelationshipStore.isBlocked(message.author.id)
        || message.content.includes("||") || channel.nsfw) return original;
    const max = Math.max(40, Math.min(500, settings.store.length));
    const chars = Array.from(message.content);
    const text = message.author.username + " · " + chars.slice(0, max).join("") + (chars.length > max ? "…" : "");
    return <Tooltip text={text}>
        {({ onMouseEnter, onMouseLeave }) => <Component {...props}
            onMouseEnter={(e: MouseEvent) => { props.onMouseEnter?.(e); onMouseEnter(); }}
            onMouseLeave={(e: MouseEvent) => { props.onMouseLeave?.(e); onMouseLeave(); }}
        />}
    </Tooltip>;
}
