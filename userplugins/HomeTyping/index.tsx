/*
 * Vencord, a Discord client mod
 * Copyright (c) 2024 Vendicated and contributors
 * SPDX-License-Identifier: GPL-3.0-or-later
 */

import definePlugin from "@utils/types";
import { PrivateChannelSortStore, TypingStore, UserStore, useStateFromStores } from "@webpack/common";

// Adapted from Equicord · src/equicordplugins/homeTyping/index.tsx
export default definePlugin({
    name: "HomeTyping",
    description: "Show a typing indicator on Home when someone types in a direct message.",
    tags: ["Chat"],
    authors: [{ name: "Samwich", id: 0n }],
    renderTypingIcon() {
        return <span role="img" aria-label="Typing in direct messages" title="Typing in direct messages">•••</span>;
    },
    isTyping() {
        return useStateFromStores([TypingStore, PrivateChannelSortStore, UserStore], () => {
            const self = UserStore.getCurrentUser()?.id;
            return !!self && PrivateChannelSortStore.getPrivateChannelIds().some(id =>
                Object.keys(TypingStore.getTypingUsers(id) ?? {}).some(userId => userId !== self)
            );
        });
    },
    patches: [
        {
            find: "#{intl::DISCODO_DISABLED}",
            replacement:
                [
                    {
                        match: /(?<=BUTTON_HOME.{0,10}children:)(\(0,\i.jsxs?\)\(\i,{}\))/,
                        replace: "(vcIsTyping ? $self.renderTypingIcon() : $1)"
                    },
                    // define isTyping earlier in the function so i dont bReAk ThE rUlEs Of HoOkS
                    {
                        match: /if\(null==\i\)return null;/,
                        replace: "let vcIsTyping = $self.isTyping();$&"
                    }
                ],
            group: true
        }
    ]
});
