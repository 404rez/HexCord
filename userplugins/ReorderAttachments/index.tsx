// SPDX-License-Identifier: GPL-3.0-or-later
// Based on Endcord / ReorderAttachments by rootpoi. Copyright 2024–2026 Vendicated and contributors.
import definePlugin from "@utils/types";
import { DraftType, Menu, SelectedChannelStore, showToast, UploadAttachmentStore, UploadManager } from "@webpack/common";

function move(channelId: string, id: string, delta: number) {
    if (SelectedChannelStore.getChannelId() !== channelId) return;
    const draftType = DraftType.ChannelMessage;
    const uploads = [...UploadAttachmentStore.getUploads(channelId, draftType)];
    const index = uploads.findIndex(item => item.id === id);
    const next = index + delta;
    if (index < 0 || next < 0 || next >= uploads.length) return;
    uploads.splice(next, 0, ...uploads.splice(index, 1));
    try {
        UploadManager.setUploads({ uploads, channelId, draftType });
    } catch {
        showToast({ text: "Cannot reorder attachments in this client.", variant: "critical" });
    }
}

export default definePlugin({
    name: "ReorderAttachments",
    description: "Move pending attachments earlier or later from the composer menu.",
    authors: [{ name: "rootpoi", id: 0n }],
    tags: ["Chat", "Accessibility"],
    contextMenus: {
        "textarea-context"(children) {
            const id = SelectedChannelStore.getChannelId();
            if (!id || !UploadManager.setUploads) return;
            const files = UploadAttachmentStore.getUploads(id, DraftType.ChannelMessage);
            if (files.length < 2) return;
            children.push(<Menu.MenuItem id="hc-reorder" label="Reorder attachments">
                {files.map((file, i) => <Menu.MenuItem key={file.id} id={"hc-file-" + file.id} label={(i + 1) + ". " + file.filename}>
                    <Menu.MenuItem id={"hc-up-" + file.id} label="Move earlier" disabled={!i} action={() => move(id, file.id, -1)} />
                    <Menu.MenuItem id={"hc-down-" + file.id} label="Move later" disabled={i === files.length - 1} action={() => move(id, file.id, 1)} />
                </Menu.MenuItem>)}
            </Menu.MenuItem>);
        }
    }
});
