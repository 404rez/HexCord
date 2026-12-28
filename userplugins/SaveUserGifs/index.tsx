// SPDX-License-Identifier: GPL-3.0-or-later
// Based on TestCord / SaveUserGifs by nnenaza. Copyright 2024–2026 Vendicated and contributors.
import { definePluginSettings } from "@api/Settings";
import definePlugin, { OptionType } from "@utils/types";
import { ConfirmModal } from "@components/ConfirmModal";
import { closeModal, Menu, MessageStore, openModal, SelectedChannelStore, showToast, UserStore } from "@webpack/common";
import { links, update } from "../HeartGifs/store";

const settings = definePluginSettings({
    maximum: { type: OptionType.NUMBER, description: "Loaded messages to inspect (1–200).", default: 100 },
    folder: { type: OptionType.STRING, description: "Destination in HeartGifs. Enable HeartGifs to browse saved links.", default: "Collected" }
});
const key = "hc-collect-gifs";
function close() { closeModal(key); }

export default definePlugin({
    name: "SaveUserGifs",
    description: "Review a user’s public GIF links from loaded channel messages and save them in HeartGifs.",
    authors: [{ name: "nnenaza", id: 0n }],
    tags: ["Chat", "Media"],
    settings,
    stop: close,
    flux: { LOGOUT: close },
    contextMenus: {
        "user-context"(children, { user }) {
            const owner = UserStore.getCurrentUser()?.id;
            const channel = SelectedChannelStore.getChannelId();
            if (!owner || !channel || !user?.id) return;
            children.push(<Menu.MenuItem id="hc-collect" label="Collect public GIF links here" action={() => {
                if (owner !== UserStore.getCurrentUser()?.id || channel !== SelectedChannelStore.getChannelId()) return;
                const messages = MessageStore.getMessages(channel)._array.slice(-Math.max(1, Math.min(200, settings.store.maximum)));
                const urls = [...new Set(messages.filter(m => !m.blocked && m.author.id === user.id && m.state === "SENT")
                    .flatMap(m => links(m.content ?? "")))].slice(0, 100);
                if (!urls.length) return showToast({ text: "No supported GIF links loaded for this user." });
                const folder = settings.store.folder.trim() || "Favorites";
                openModal(props => <ConfirmModal {...props} title={"Save " + urls.length + " links in " + folder + "?"}
                    subtitle={"From loaded messages by " + user.username + ". Preview: " + urls.slice(0, 3).join(", ")}
                    confirmText="Save to Heart GIFs" cancelText="Cancel" variant="primary"
                    onConfirm={async () => {
                        try {
                            const count = await update(owner, urls, folder);
                            showToast({ text: "Saved or updated " + count + " links in Heart GIFs." });
                        } catch { showToast({ text: "Could not save GIFs.", variant: "critical" }); }
                    }} />, { modalKey: key });
            }} />);
        }
    }
});
