// SPDX-License-Identifier: GPL-3.0-or-later
// Based on nightcord / SelfDestruct by Nightcord. Copyright 2024–2026 Vendicated and contributors.
import { definePluginSettings } from "@api/Settings";
import definePlugin, { OptionType } from "@utils/types";
import { ConfirmModal } from "@components/ConfirmModal";
import { closeModal, Menu, MessageStore, openModal, RestAPI, SelectedChannelStore, showToast, UserStore } from "@webpack/common";

const settings = definePluginSettings({
    seconds: { type: OptionType.NUMBER, description: "Seconds until deletion review (10–10800). Switching channels cancels the timer.", default: 60 }
});

const key = "hc-delete-timer";
let target = "";
let deadline = 0;
let job: ReturnType<typeof setTimeout> | undefined;
function cancel() {
    clearTimeout(job);
    job = undefined;
    target = "";
    closeModal(key);
}
function start(channel: string, id: string, owner: string) {
    if (target || SelectedChannelStore.getChannelId() !== channel || owner !== UserStore.getCurrentUser()?.id) return;
    const delay = Math.min(10800, Math.max(10, settings.store.seconds || 60)) * 1000;
    deadline = Date.now() + delay;
    target = id;
    const current = () => {
        if (target !== id || channel !== SelectedChannelStore.getChannelId() || owner !== UserStore.getCurrentUser()?.id) return;
        const message = MessageStore.getMessage(channel, id);
        return message?.author?.id === owner && message.state === "SENT" && !message.webhookId ? message : undefined;
    };
    job = setTimeout(() => {
        const message = current();
        if (!message) return cancel();
        openModal(props => <ConfirmModal {...props}
            title="Timer finished. Delete this message?" subtitle={message.content.slice(0, 100) || "This also removes attachments."}
            confirmText="Delete permanently" cancelText="Keep message" variant="critical"
            onCloseCallback={() => { target = ""; job = undefined; }}
            onConfirm={async () => {
                if (current()?.content !== message.content) return showToast({ text: "The message or channel changed." });
                try { await RestAPI.del({ url: "/channels/" + channel + "/messages/" + id }); }
                catch { showToast({ text: "Could not delete the message.", variant: "critical" }); }
            }} />, { modalKey: key });
    }, delay);
    showToast({ text: "Deletion review scheduled for " + new Date(deadline).toLocaleTimeString() });
}

export default definePlugin({
    name: "SelfDestruct",
    description: "Set a timer on one of your loaded messages and review its deletion when the timer expires.",
    authors: [{ name: "Nightcord", id: 0n }],
    tags: ["Chat", "Utility"],
    settings,
    stop: cancel,
    flux: {
        LOGOUT: cancel,
        CHANNEL_SELECT: cancel,
        MESSAGE_DELETE({ id }) { if (target === id) cancel(); }
    },
    contextMenus: {
        message(children, { message }) {
            const owner = UserStore.getCurrentUser()?.id;
            if (!owner || message?.author?.id !== owner || message.webhookId || message.state !== "SENT" || !/^\d+$/.test(message.id)
                || !/^\d+$/.test(message.channel_id) || (target && message.id !== target)) return;
            children.push(<Menu.MenuItem id="hc-delete-timer"
                label={target ? "Cancel deletion timer · " + Math.max(0, Math.ceil((deadline - Date.now()) / 1000)) + "s" : "Set deletion review timer"}
                action={target ? cancel : () => start(message.channel_id, message.id, owner)} />);
        }
    }
});
