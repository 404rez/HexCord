// SPDX-License-Identifier: GPL-3.0-or-later
// Based on nightcord / QuickMessages by nobody. Copyright 2024–2026 Vendicated and contributors.
import { definePluginSettings } from "@api/Settings";
import definePlugin, { OptionType } from "@utils/types";
import { insertTextIntoChatInputBox } from "@utils/discord";
import { DraftStore, DraftType, Menu, SelectedChannelStore, showToast, UserStore } from "@webpack/common";

const settings = definePluginSettings({
    maximum: { type: OptionType.NUMBER, description: "Maximum session snippets per conversation (1–10).", default: 5 },
    spacing: { type: OptionType.BOOLEAN, description: "Leave a space after the snippet.", default: true }
});
const entries = new Map<string, string[]>();
function clear() { entries.clear(); }

export default definePlugin({
    name: "QuickMessages",
    description: "Capture draft snippets for this conversation and reuse them from the attachment menu this session.",
    authors: [{ name: "nobody", id: 0n }],
    tags: ["Chat", "Utility"],
    settings,
    stop: clear,
    flux: {
        LOGOUT: clear,
        CHANNEL_DELETE({ channel }) { if (channel?.id) entries.delete(channel.id); }
    },
    contextMenus: {
        "channel-attach"(children, { channel }) {
            const owner = UserStore.getCurrentUser()?.id;
            if (!owner || !channel || channel.id !== SelectedChannelStore.getChannelId()) return;
            const id = channel.id;
            const current = () => SelectedChannelStore.getChannelId() === id && UserStore.getCurrentUser()?.id === owner;
            const items = entries.get(id) ?? [];
            const snapshot = DraftStore.getDraft(id, DraftType.ChannelMessage)?.trim();
            const canSave = snapshot && !items.includes(snapshot) && items.length < Math.max(1, Math.min(10, settings.store.maximum));
            children.push(<Menu.MenuItem id="hc-quick-slots" label={"Quick messages (" + items.length + ")"}>
                <Menu.MenuItem id="hc-quick-capture" label="Save current draft in this conversation" disabled={!canSave}
                    action={() => {
                        if (!canSave || !current() || DraftStore.getDraft(id, DraftType.ChannelMessage)?.trim() !== snapshot) return;
                        if (!entries.has(id) && entries.size >= 24) return showToast({ text: "Clear an existing conversation’s snippets first." });
                        entries.set(id, [snapshot, ...items]);
                        showToast({ text: "Draft saved for this session." });
                    }} />
                {items.map((text, i) => <Menu.MenuItem key={i} id={"hc-slot-" + i} label={text.slice(0, 50)}>
                    <Menu.MenuItem id={"hc-slot-insert-" + i} label="Insert into draft"
                        action={() => { if (current()) insertTextIntoChatInputBox(text + (settings.store.spacing ? " " : "")); }} />
                    <Menu.MenuItem id={"hc-slot-update-" + i} label="Replace with current draft" disabled={!snapshot || items.includes(snapshot)}
                        action={() => {
                            if (!current() || !snapshot || items.includes(snapshot) || DraftStore.getDraft(id, DraftType.ChannelMessage)?.trim() !== snapshot) return;
                            entries.set(id, items.map((item, index) => index === i ? snapshot : item));
                        }} />
                    <Menu.MenuItem id={"hc-slot-remove-" + i} label="Forget snippet" action={() => {
                        if (!current()) return;
                        if (items.length <= 1) entries.delete(id);
                        else entries.set(id, items.filter((_, index) => i !== index));
                    }} />
                </Menu.MenuItem>)}
                {items.length > 0 && <Menu.MenuItem id="hc-clear-slots" label="Forget all here" action={() => entries.delete(id)} />}
            </Menu.MenuItem>);
        }
    }
});
