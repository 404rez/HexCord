/*
 * Vencord, a Discord client mod
 * Copyright (c) 2024 Vendicated and contributors
 * SPDX-License-Identifier: GPL-3.0-or-later
 */

import { findOption, RequiredMessageOption, sendBotMessage } from "@api/Commands";
import definePlugin from "@utils/types";

function annoil(input: string) {
    return Array.from(new Intl.Segmenter().segment(input), ({ segment }) =>
        /\s/u.test(segment) ? segment : "||" + segment.replace(/[|\\]/g, "\\$&") + "||").join("");
}

// Adapted for HexCord from TestCord / src/testcordplugins/annoiler/index.ts
export default definePlugin({
    name: "Annoiler",
    description: "Use /annoil to wrap each character in a separate spoiler.",
    tags: ["Chat", "Fun"],
    authors: [{ name: "x2b and Kyza", id: 0n }],
    dependencies: ["CommandsAPI"],
    commands: [
        {
            name: "annoil",
            description: "Makes you send messages with spoilers around every single character.",
            options: [RequiredMessageOption],
            execute(opts, ctx) {
                const content = annoil(findOption(opts, "message", ""));
                if (content.length > 2000) {
                    sendBotMessage(ctx.channel.id, { content: "Spoiler output exceeds 2,000 characters." });
                    return;
                }
                return { content };
            }
        }
    ]
});
