// HexCord port of Kernixcord / src/kernixcordplugins/dmReadReceipt/index.tsx
/*
 * Vencord, a Discord client mod
 * Copyright (c) 2026 Vendicated and contributors
 * SPDX-License-Identifier: GPL-3.0-or-later
 */
import definePlugin from "@utils/types";
import { MessageStore, TypingStore, UserStore, useStateFromStores } from "@webpack/common";

export function indicator(typing: boolean, last: any, recipient: string, message: any) {
    if (!recipient || !last) return "";
    if (last.author?.id === recipient && +last.timestamp > +message.timestamp) return "Posted later";
    return typing && message.id === last.id ? "Typing…" : "";
}
function Hint({ message, channel }: any) {
    const recipient = channel.recipients[0];
    const hint = useStateFromStores([MessageStore, TypingStore], () =>
        indicator(TypingStore.isTyping(channel.id, recipient), MessageStore.getLastMessage(channel.id), recipient, message));
    return hint ? <small title="Discord does not report whether this DM was read." style={{ color: "var(--text-muted)" }}>{hint}</small> : null;
}

export default definePlugin({
    name: "DmReadReceipt",
    description: "Mark your DMs when the recipient types or posts later. These are activity hints, never proof of a read.",
    authors: [{ name: "feelslove", id: 0n }, { name: "HexCord", id: 0n }],
    tags: ["Chat"],
    dependencies: ["MessageDecorationsAPI"],
    renderMessageDecoration({ message, channel }) {
        return message?.author && message.author.id === UserStore.getCurrentUser()?.id && channel?.type === 1 && channel.recipients[0] ?
            <Hint message={message} channel={channel}/> : null;
    }
});
