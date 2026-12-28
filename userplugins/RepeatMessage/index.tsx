// SPDX-License-Identifier: GPL-3.0-or-later
// Based on TestCord / RepeatMessage by x2b. Copyright 2024–2026 Vendicated and contributors.
import { definePluginSettings } from "@api/Settings";
import { insertTextIntoChatInputBox } from "@utils/discord";
import definePlugin, { OptionType } from "@utils/types";
import type { Message } from "@vencord/discord-types";
import { ChannelStore, FluxDispatcher, Menu, SelectedChannelStore, showToast } from "@webpack/common";

const settings = definePluginSettings({
    showButton: { type: OptionType.BOOLEAN, description: "Show the shortcut on the message hover bar.", default: true },
    neutralize: { type: OptionType.BOOLEAN, description: "Prevent copied mentions from pinging.", default: true }
});

function insert(message: Message, reply: boolean) {
    const channel = ChannelStore.getChannel(message.channel_id);
    if (!channel || SelectedChannelStore.getChannelId() !== channel.id)
        return showToast({ text: "Open the original channel first.", variant: "critical" });
    if (reply) FluxDispatcher.dispatch({
        type: "CREATE_PENDING_REPLY", channel, message, shouldMention: false, showMentionToggle: !channel.isPrivate()
    });
    const text = settings.store.neutralize ? message.content.replace(/@(?=everyone|here|[!&]?\d)/gi, "@\u200B") : message.content;
    insertTextIntoChatInputBox(text);
}

function Icon() {
    return <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" aria-hidden="true">
        <path d="M4 10V6h15m-4-4 4 4-4 4m5 4v4H5m4-4-4 4 4 4" />
    </svg>;
}

export default definePlugin({
    name: "RepeatMessage",
    description: "Reuse message text as an editable draft. Shift-click the hover button to reply.",
    authors: [{ name: "x2b", id: 0n }],
    tags: ["Chat", "Utility"],
    dependencies: ["MessagePopoverAPI"],
    settings,
    contextMenus: {
        message(children, { message }) {
            if (!message?.content) return;
            // RepeatMessages by Tolgchu and thororen. Expose reply mode without a modifier key.
            children.push(<Menu.MenuItem id="hc-repeat-draft" label="Reuse as draft" action={() => insert(message, false)} />,
                <Menu.MenuItem id="hc-repeat-reply" label="Reuse as reply draft" action={() => insert(message, true)} />);
        }
    },
    messagePopoverButton: {
        icon: Icon,
        render(message) {
            if (!message.content || !settings.store.showButton) return null;
            return {
                icon: Icon, label: "Reuse as draft · Shift to reply",
                onClick: event => insert(message, event.shiftKey)
            };
        }
    }
});
