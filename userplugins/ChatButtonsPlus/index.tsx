// SPDX-License-Identifier: GPL-3.0-or-later
// Based on TestCord / ChatButtonsPlus by x2b. Copyright 2024–2026 Vendicated and contributors.
import { ChatBarButton } from "@api/ChatButtons";
import { definePluginSettings } from "@api/Settings";
import { insertTextIntoChatInputBox } from "@utils/discord";
import definePlugin, { OptionType } from "@utils/types";
import { SelectedChannelStore } from "@webpack/common";

const settings = definePluginSettings({
    buttons: {
        type: OptionType.STRING,
        description: "Enter icon=message pairs separated by |. Use up to five emoji or short text labels.",
        default: "👍=Sounds good!|⌛=One moment, please."
    },
    spacing: { type: OptionType.BOOLEAN, description: "Append a space after each insertion.", default: true }
});

function Icon() { return <span aria-hidden="true">＋</span>; }

export default definePlugin({
    name: "ChatButtonsPlus",
    description: "Add up to five labeled composer buttons that insert your own text as drafts.",
    authors: [{ name: "x2b", id: 0n }],
    tags: ["Chat", "Shortcuts"],
    dependencies: ["ChatInputButtonAPI"],
    settings,
    chatBarButton: {
        icon: Icon,
        render({ isMainChat, channel }) {
            const { buttons, spacing } = settings.use(["buttons", "spacing"]);
            if (!isMainChat) return null;
            const items = buttons.split("|").map(entry => {
                const [label, ...parts] = entry.split("=");
                return { label: label.trim(), text: parts.join("=").trim() };
            }).filter(({ label, text }) => label && text && [...label].length <= 6).slice(0, 5);
            return <div style={{ display: "flex", gap: 2 }}>
                {items.map(({ label, text }, i) => <ChatBarButton key={i} tooltip={"Insert: " + text.slice(0, 80)}
                    onClick={() => {
                        if (channel.id === SelectedChannelStore.getChannelId()) insertTextIntoChatInputBox(text + (spacing ? " " : ""));
                    }}>
                    <span style={{ fontSize: 13 }}>{label}</span>
                </ChatBarButton>)}
            </div>;
        }
    }
});
