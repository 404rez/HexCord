// HexCord adaptation of Argon · src/argonplugins/ArgonTag/index.tsx
/*
 * Vencord, a Discord client mod
 * Copyright (c) 2026 Vendicated and contributors
 * SPDX-License-Identifier: GPL-3.0-or-later
 */

import definePlugin from "@utils/types";
const TARGET_USER_ID = "1212639964605718582";

function ArgonTag() {
    return (
        <span
            style={{
                display: "inline-flex",
                alignItems: "center",
                gap: 2,
                position: "relative",
                top: -1,
                backgroundColor: "#a259ff",
                color: "#ffffff",
                borderRadius: 3,
                padding: "1px 4px 0",
                marginLeft: 4,
                fontSize: 10,
                fontWeight: 600,
                lineHeight: "12px",
                letterSpacing: "0.02em",
                textTransform: "uppercase",
                whiteSpace: "nowrap",
            }}
        >

            Argon
        </span>
    );
}

export default definePlugin({
    name: "ArgonTag",
    description: "Shows a purple Argon tag next to the dev's name.",
    authors: [{ name: "Zarak", id: 0n }],

    dependencies: ["MemberListDecoratorsAPI", "MessageDecorationsAPI"],



    renderMessageDecoration(props: { message: { author: { id: string; }; }; }) {
        return props.message.author.id === TARGET_USER_ID ? <ArgonTag /> : null;
    },

    renderMemberListDecorator(props: { user: { id: string; }; }) {
        return props.user.id === TARGET_USER_ID ? <ArgonTag /> : null;
    },
});
