// SPDX-License-Identifier: GPL-3.0-or-later
// Based on OpenCord / AutoReplyContent by SirPhantom89. Copyright 2024–2026 Vendicated and contributors.
import { definePluginSettings } from "@api/Settings";
import definePlugin, { OptionType } from "@utils/types";
import { insertTextIntoChatInputBox } from "@utils/discord";
import { SelectedChannelStore, UserStore } from "@webpack/common";

const settings = definePluginSettings({
    trigger: { type: OptionType.STRING, description: "Phrase to match.", default: "are you there" },
    replies: { type: OptionType.STRING, description: "Responses separated by |. Use {name} for the sender.", default: "Yes, {name}!|Back in a minute." },
    exact: { type: OptionType.BOOLEAN, description: "Require the entire message to match.", default: false },
    sensitive: { type: OptionType.BOOLEAN, description: "Require exact capitalization.", default: false },
    channels: { type: OptionType.STRING, description: "Limit to these comma-separated channel IDs. Leave empty for all.", default: "" }
});

export default definePlugin({
    name: "AutoReplyContent",
    description: "Offer a draft reply below incoming messages matching a configured phrase.",
    authors: [{ name: "SirPhantom89", id: 0n }],
    tags: ["Chat", "Utility"],
    dependencies: ["MessageAccessoriesAPI"],
    settings,
    renderMessageAccessory({ message }) {
        const { trigger, replies, exact, sensitive, channels } = settings.use(["trigger", "replies", "exact", "sensitive", "channels"]);
        if (!trigger.trim() || !message?.content || message.author?.bot || message.author?.id === UserStore.getCurrentUser()?.id) return null;
        if (channels.trim() && !channels.split(",").some(id => id.trim() === message.channel_id)) return null;
        const clean = (value: string) => sensitive ? value.trim() : value.toLowerCase().trim();
        if (exact ? clean(message.content) !== clean(trigger) : !clean(message.content).includes(clean(trigger))) return null;
        return <div>{replies.split("|").map(s => s.trim()).filter(Boolean).slice(0, 4).map((text, i) => {
            const draft = text.replaceAll("{name}", () => message.author.username);
            return <button key={i} style={{ color: "var(--text-link)", padding: 4 }} title="Insert as draft"
                onClick={() => { if (SelectedChannelStore.getChannelId() === message.channel_id) insertTextIntoChatInputBox(draft); }}>
                {draft.slice(0, 60)}
            </button>;
        })}</div>;
    }
});
