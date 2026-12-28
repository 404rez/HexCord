// SPDX-License-Identifier: GPL-3.0-or-later
// Based on TestCord / Freaky by x2b. Copyright 2024–2026 Vendicated and contributors.
import { findOption, RequiredMessageOption, sendBotMessage } from "@api/Commands";
import { definePluginSettings } from "@api/Settings";
import definePlugin, { OptionType } from "@utils/types";

const settings = definePluginSettings({
    addEmoji: { type: OptionType.BOOLEAN, description: "End with a random heart or tongue emoji.", default: true }
});

export default definePlugin({
    name: "Freaky",
    description: "Use /freakytransform to send bold script text with an optional emoji.",
    authors: [{ name: "x2b", id: 0n }],
    tags: ["Commands", "Fun"],
    settings,
    dependencies: ["CommandsAPI"],
    commands: [{
        name: "freakytransform",
        description: "Send Latin letters as mathematical bold script.",
        options: [RequiredMessageOption],
        execute(opts, ctx) {
            let content = findOption(opts, "message", "").replace(/[A-Za-z]/g, c =>
                String.fromCodePoint(c.charCodeAt(0) + (c >= "a" ? 0x1D4EA - 97 : 0x1D4D0 - 65)));
            if (settings.store.addEmoji) content += Math.random() < 0.25 ? " 👅" : " ❤️";
            if (content.length > 2000) {
                sendBotMessage(ctx.channel.id, { content: "Formatted text exceeds 2,000 characters." });
                return;
            }
            return { content };
        }
    }]
});
