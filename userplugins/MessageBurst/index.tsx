// SPDX-License-Identifier: GPL-3.0-or-later
// Based on Argon / MessageBurst by port22exposed. Copyright 2024–2026 Vendicated and contributors.
import { definePluginSettings } from "@api/Settings";
import definePlugin, { OptionType } from "@utils/types";
import { findByPropsLazy } from "@webpack";
const editor = findByPropsLazy("deleteMessage", "startEditMessage");
const edits = findByPropsLazy("isEditing", "isEditingAny");
import { DraftStore, DraftType, Menu, MessageStore, SelectedChannelStore, showToast, UserStore } from "@webpack/common";

const settings = definePluginSettings({
    seconds: { type: OptionType.NUMBER, description: "Merge window in seconds (3–300).", default: 30 },
    space: { type: OptionType.BOOLEAN, description: "Separate messages with a space instead of a line break.", default: false },
    attachments: { type: OptionType.BOOLEAN, description: "Include previous messages with attachments.", default: false }
});

function candidate() {
    const id = SelectedChannelStore.getChannelId();
    if (!id || edits.isEditingAny(id)) return;
    const history = MessageStore.getMessages(id);
    const last = history?._array.at(-1);
    if (!last || history.hasMoreAfter || last.state !== "SENT" || last.author.id !== UserStore.getCurrentUser()?.id) return;
    if (!settings.store.attachments && last.attachments?.length) return;
    const age = Date.now() - last.timestamp.getTime();
    if (age < 0 || age > Math.min(300, Math.max(3, settings.store.seconds)) * 1000) return;
    const draft = DraftStore.getDraft(id, DraftType.ChannelMessage);
    if (!draft?.trim()) return;
    const content = last.content + (settings.store.space ? " " : "\n") + draft;
    if (content.length > 2000) return;
    return { id, target: last.id, content };
}

export default definePlugin({
    name: "MessageBurst",
    description: "Append a draft to your recent message through Discord’s edit preview from the composer menu.",
    authors: [{ name: "port22exposed", id: 0n }],
    tags: ["Chat", "Utility"],
    settings,
    contextMenus: {
        "textarea-context"(children) {
            const item = candidate();
            if (!item) return;
            children.push(<Menu.MenuItem id="hc-burst" label="Merge into recent message"
                subtext="Opens an edit preview. Original draft stays in the composer."
                action={() => {
                    const now = candidate();
                    if (now?.target !== item.target || now?.content !== item.content)
                        return showToast({ text: "Recent message or draft changed." });
                    editor.startEditMessage(item.id, item.target, item.content);
                }} />);
        }
    }
});
