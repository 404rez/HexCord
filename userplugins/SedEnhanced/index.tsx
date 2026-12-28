// SPDX-License-Identifier: GPL-3.0-or-later
// Based on Argon / SedEnhanced by dawn, Willow and kat. Copyright 2024–2026 Vendicated and contributors.
import { definePluginSettings } from "@api/Settings";
import definePlugin, { OptionType } from "@utils/types";
import { findByPropsLazy } from "@webpack";
const editor = findByPropsLazy("deleteMessage", "startEditMessage");
const edits = findByPropsLazy("isEditing", "isEditingAny");
import { ApplicationCommandInputType, ApplicationCommandOptionType, findOption, RequiredMessageOption, sendBotMessage } from "@api/Commands";
import { MessageStore, PendingReplyStore, UserStore } from "@webpack/common";

const settings = definePluginSettings({
    all: { type: OptionType.BOOLEAN, description: "Replace all matches even without the g flag.", default: false }
});

export default definePlugin({
    name: "SedEnhanced",
    description: "Preview substitutions in your latest editable message with /substitute or target a reply.",
    authors: [{ name: "dawn, Willow and kat", id: 0n }],
    tags: ["Commands", "Chat"],
    settings,
    dependencies: ["CommandsAPI"],
    commands: [{
        name: "substitute",
        description: "Open an edit preview using s/old/new/ with optional g (all) and i (ignore case).",
        inputType: ApplicationCommandInputType.BUILT_IN,
        options: [RequiredMessageOption],
        execute(opts, { channel }) {
            const report = (content: string) => { sendBotMessage(channel.id, { content }); };
            const parsed = /^s\/((?:\\.|[^/\\])+)\/((?:\\.|[^/\\])*)\/([gi]{0,2})$/.exec(findOption(opts, "message", "").trim());
            if (!parsed) return report("Use s/find/replace/gi with literal text. Escape slashes as \\/.");
            const pending = PendingReplyStore.getPendingReply(channel.id)?.message;
            const target = pending ?? MessageStore.getLastEditableMessage(channel.id);
            if (!target || target.author.id !== UserStore.getCurrentUser()?.id || edits.isEditingAny(channel.id))
                return report("Choose your own editable message first.");
            const pattern = parsed[1].replace(/\\\//g, "/").replace(/[.*+?^\x24{}()|[\]\\]/g, "\\$&");
            const flags = (settings.store.all || parsed[3].includes("g") ? "g" : "") + (parsed[3].includes("i") ? "i" : "");
            const text = target.content.replace(new RegExp(pattern, flags), () => parsed[2].replace(/\\\//g, "/"));
            if (text === target.content || !text.trim() || text.length > 2000) return report("No usable change found.");
            editor.startEditMessage(channel.id, target.id, text);
        }
    }]
});
