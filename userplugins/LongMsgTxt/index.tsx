// SPDX-License-Identifier: GPL-3.0-or-later
// Based on TestCord / LongMsgTxt by x2b. Copyright 2024–2026 Vendicated and contributors.
import { definePluginSettings } from "@api/Settings";
import definePlugin, { OptionType } from "@utils/types";
import { ChannelStore, DraftStore, DraftType, Menu, SelectedChannelStore, showToast, UploadHandler } from "@webpack/common";

const settings = definePluginSettings({
    fileName: { type: OptionType.STRING, description: "Base filename for the text attachment.", default: "message" },
    minimum: { type: OptionType.NUMBER, description: "Minimum draft characters to show the action.", default: 1 }
});

export default definePlugin({
    name: "LongMsgTxt",
    description: "Attach the current channel draft as a UTF-8 text file from the composer menu.",
    authors: [{ name: "x2b", id: 0n }],
    tags: ["Chat", "Utility"],
    settings,
    contextMenus: {
        "textarea-context"(children) {
            const id = SelectedChannelStore.getChannelId();
            const channel = id && ChannelStore.getChannel(id);
            if (!id || !channel) return;
            const text = DraftStore.getDraft(id, DraftType.ChannelMessage);
            if (!text?.trim() || text.length < settings.store.minimum) return;
            children.push(<Menu.MenuItem id="hc-draft-file" label="Attach channel draft as text"
                subtext="Keeps draft text. Review before sending."
                action={async () => {
                    if (SelectedChannelStore.getChannelId() !== id || DraftStore.getDraft(id, DraftType.ChannelMessage) !== text)
                        return showToast({ text: "Draft changed. Open the menu again." });
                    const base = settings.store.fileName.trim().replace(/[^\p{L}\p{N}_ -]/gu, "_").slice(0, 60) || "message";
                    const file = new File([text], base + ".txt", { type: "text/plain;charset=utf-8" });
                    try {
                        await UploadHandler.promptToUpload([file], channel, DraftType.ChannelMessage);
                    } catch { showToast({ text: "Could not attach the draft.", variant: "critical" }); }
                }} />);
        }
    }
});
