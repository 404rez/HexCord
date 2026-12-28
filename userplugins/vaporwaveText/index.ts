/*
 * Vencord, a Discord client mod
 * Copyright (c) 2026 Vendicated and contributors
 * SPDX-License-Identifier: GPL-3.0-or-later
 */

// Adapted for HexCord from evencord by 404rez with Codex.
import { findOption, RequiredMessageOption } from "@api/Commands";
import definePlugin, { OptionType } from "@utils/types";
import { definePluginSettings } from "@api/Settings";
import { addMessagePreSendListener, removeMessagePreSendListener, MessageSendListener } from "@api/MessageEvents";

// AutoVaporwave (TestCord, Sharp). Avoid altering commands, links, mentions or markup.
const settings = definePluginSettings({
    automatic: { type: OptionType.BOOLEAN, default: false, description: "Convert ordinary outgoing text to fullwidth automatically." },
    channels: { type: OptionType.STRING, default: "", description: "Only convert in these comma-separated channel IDs. Empty allows all channels." }
});
const convert: MessageSendListener = (channel, message) => {
    const { automatic, channels } = settings.store;
    if (!automatic || !message.content || /^\s*[/!>]|https?:\/\/|www\.|[`@<>*_|~]|:\w+:|⁣/i.test(message.content)) return;
    if (channels.trim() && !channels.split(",").some(id => id.trim() === channel)) return;
    message.content = toFullwidth(message.content);
};

/** Convert ASCII to fullwidth characters: "aesthetic" -> "ａｅｓｔｈｅｔｉｃ" */
function toFullwidth(text: string): string {
    return text.replace(/[ -~]/g, c =>
        c === " " ? "　" : String.fromCharCode(c.charCodeAt(0) + 0xFEE0)
    );
}

export default definePlugin({
    name: "VaporwaveText",
    description: "HexCord · Adds /vaporwave to turn your message into ａｅｓｔｈｅｔｉｃ fullwidth text.",
    authors: [{ name: "Sharp", id: 0n }],
    tags: ["Commands", "Fun"],
    settings,
    dependencies: ["CommandsAPI", "MessageEventsAPI"],
    start() { addMessagePreSendListener(convert); },
    stop() { removeMessagePreSendListener(convert); },
    commands: [
        {
            name: "vaporwave",
            description: "Convert text to fullwidth ａｅｓｔｈｅｔｉｃ characters",
            options: [RequiredMessageOption],
            execute: opts => ({
                content: toFullwidth(findOption(opts, "message", ""))
            })
        }
    ]
});
