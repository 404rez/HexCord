// SPDX-License-Identifier: GPL-3.0-or-later
// Based on Endcord / QuickDelete by rootpoi and ewlle. Copyright 2024–2026 Vendicated and contributors.
import { definePluginSettings } from "@api/Settings";
import definePlugin, { OptionType } from "@utils/types";
import { ConfirmModal } from "@components/ConfirmModal";
import { closeModal, MessageStore, openModal, RestAPI, SelectedChannelStore, showToast, UserStore } from "@webpack/common";

const settings = definePluginSettings({
    alternate: { type: OptionType.BOOLEAN, description: "Use Ctrl+Shift+Delete instead of Alt+Delete.", default: false },
    toast: { type: OptionType.BOOLEAN, description: "Confirm successful deletion with a toast.", default: true }
});
let key: string | undefined;
let busy = false;
function latest(id: string) {
    const history = MessageStore.getMessages(id);
    if (!history || history.hasMoreAfter) return;
    const me = UserStore.getCurrentUser()?.id;
    return history._array.slice().reverse().find(m => me && m.author.id === me && m.state === "SENT" && !m.webhookId);
}
function press(event: KeyboardEvent) {
    if (key || busy || event.isComposing || event.repeat || event.defaultPrevented || event.metaKey || event.key !== "Delete") return;
    if (settings.store.alternate ? !event.ctrlKey || !event.shiftKey || event.altKey : !event.altKey || event.ctrlKey || event.shiftKey) return;
    const id = SelectedChannelStore.getChannelId();
    if (!id || !/^\d+$/.test(id)) return;
    const target = latest(id);
    if (!target || !/^\d+$/.test(target.id)) return;
    event.preventDefault();
    key = openModal(props => <ConfirmModal {...props}
        title="Delete your latest message?"
        subtitle={"Permanently remove this message and its attachments? " + target.content.slice(0, 100)}
        confirmText="Delete message" cancelText="Keep message" variant="critical"
        onCloseCallback={() => { key = undefined; }}
        onConfirm={async () => {
            if (!key || busy || SelectedChannelStore.getChannelId() !== id || latest(id)?.id !== target.id) return;
            busy = true;
            try {
                await RestAPI.del({ url: "/channels/" + id + "/messages/" + target.id });
                if (settings.store.toast) showToast({ text: "Message deleted." });
            } catch { showToast({ text: "Deletion failed.", variant: "critical" }); }
            finally { busy = false; }
        }} />);
}

export default definePlugin({
    name: "QuickDelete",
    description: "Review and delete your latest loaded message with Alt+Delete or Ctrl+Shift+Delete.",
    authors: [{ name: "rootpoi and ewlle", id: 0n }],
    tags: ["Chat", "Shortcuts"],
    settings,
    start() { document.addEventListener("keydown", press); },
    stop() {
        document.removeEventListener("keydown", press);
        if (key) closeModal(key);
        key = undefined;
    }
});
