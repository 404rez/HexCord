// SPDX-License-Identifier: GPL-3.0-or-later
// Based on TestCord / SlowmodeQueue by TestCord contributors. Copyright 2024–2026 Vendicated and contributors.
import { definePluginSettings } from "@api/Settings";
import definePlugin, { OptionType } from "@utils/types";
import { insertTextIntoChatInputBox } from "@utils/discord";
import { ChannelStore, DraftStore, DraftType, Menu, SelectedChannelStore, showToast, UserStore } from "@webpack/common";

const settings = definePluginSettings({
    maximum: { type: OptionType.NUMBER, description: "Maximum queued drafts per channel (1–10).", default: 4 }
});
const queues = new Map<string, string[]>();

export default definePlugin({
    name: "SlowmodeQueue",
    description: "Keep a session queue of drafts in slowmode channels and restore them manually.",
    authors: [{ name: "TestCord contributors", id: 0n }],
    tags: ["Chat", "Utility"],
    settings,
    stop() { queues.clear(); },
    flux: { LOGOUT() { queues.clear(); } },
    contextMenus: {
        "textarea-context"(children) {
            const id = SelectedChannelStore.getChannelId();
            const user = UserStore.getCurrentUser()?.id;
            if (!id || !user) return;
            const channel = ChannelStore.getChannel(id);
            const key = user + ":" + id;
            const drafts = queues.get(key) ?? [];
            if (!channel?.rateLimitPerUser && !drafts.length) return;
            const get = () => DraftStore.getDraft(id, DraftType.ChannelMessage) ?? "";
            const current = () => SelectedChannelStore.getChannelId() === id && UserStore.getCurrentUser()?.id === user;
            const text = get();
            const full = drafts.length >= Math.max(1, Math.min(10, settings.store.maximum));
            if (!text.trim() && !drafts.length) return;
            children.push(<Menu.MenuItem id="hc-slowmode" label={"Slowmode drafts (" + drafts.length + ")"}>
                {text.trim() && <Menu.MenuItem id="hc-add-draft" label="Queue a copy of draft" disabled={full || drafts.includes(text)}
                    action={() => {
                        if (!current() || get() !== text || full || drafts.includes(text)) return;
                        if (!queues.has(key) && queues.size >= 32) return showToast({ text: "Clear an existing queue first." });
                        queues.set(key, [...drafts, text]);
                        showToast({ text: "Draft queued for manual insertion. Original kept." });
                    }} />}
                {drafts.map((draft, i) => <Menu.MenuItem id={"hc-restore-" + i} key={i} label={"Insert " + draft.slice(0, 40)}
                    action={() => { if (current()) insertTextIntoChatInputBox(draft); }} />)}
                {drafts.length > 0 && <Menu.MenuItem id="hc-pop-draft" label="Remove oldest draft"
                    action={() => { if (drafts.length === 1) queues.delete(key); else queues.set(key, drafts.slice(1)); }} />}
            </Menu.MenuItem>);
        }
    }
});
