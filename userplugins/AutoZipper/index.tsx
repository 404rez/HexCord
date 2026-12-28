// HexCord adaptation of Argon · src/equicordplugins/autoZipper/index.ts
/*
 * Vencord, a Discord client mod
 * Copyright (c) 2024 Vendicated and contributors
 * SPDX-License-Identifier: GPL-3.0-or-later
 */
import definePlugin, { OptionType } from "@utils/types";
import { definePluginSettings } from "@api/Settings";
import { UserStore, ChannelStore, DraftType, SelectedChannelStore, showToast, UploadHandler } from "@webpack/common";
import { zipSync } from "fflate";
const settings = definePluginSettings({
    extensions: { type: OptionType.STRING, default: ".psd,.blend,.csv,.log", description: "File extensions to zip on drop, separated by commas" }
});
let generation = 0;
async function drop(event: DragEvent) {
    if (event.defaultPrevented || !(event.target instanceof Element) ||
        event.target.closest('[role="dialog"], aside, [class*="threadSidebar_"]')) return;
    const composer = event.target.closest('main form [class*="channelTextArea_"]');
    const owner = UserStore.getCurrentUser()?.id;
    if (!owner || !composer?.querySelector('[data-slate-editor="true"]') ||
        document.querySelectorAll('main form [data-slate-editor="true"]').length !== 1) return;
    const files = Array.from(event.dataTransfer?.files ?? []);
    const id = SelectedChannelStore.getChannelId();
    const channel = id && ChannelStore.getChannel(id);
    const types = settings.store.extensions.toLowerCase().split(",").map(s => s.trim()).filter(s => /^\.[a-z0-9]+$/.test(s));
    const matches = (file: File) => types.some(t => file.name.toLowerCase().endsWith(t));
    if (!channel || !files.some(matches) || files.some(f => !f.size) || files.reduce((n,f) => n + f.size, 0) > 16000000) return;
    event.preventDefault();
    event.stopImmediatePropagation();
    const job = ++generation;
    try {
        const ready: File[] = [];
        for (const file of files) {
            if (job !== generation) return;
            if (!matches(file)) { ready.push(file); continue; }
            const name = file.name.replace(/[\\/:]/g, "_");
            const data = zipSync({ [name]: new Uint8Array(await file.arrayBuffer()) }, { level: 1 });
            ready.push(new File([data as BlobPart], name + ".zip", { type: "application/zip" }));
        }
        if (job === generation && composer.isConnected && UserStore.getCurrentUser()?.id === owner && SelectedChannelStore.getChannelId() === id)
            UploadHandler.promptToUpload(ready, channel, DraftType.ChannelMessage);
    } catch { showToast({ text: "Could not zip these files.", variant: "critical" }); }
}

export default definePlugin({
    name: "AutoZipper",
    description: "Zip selected file types dropped into the composer before Discord shows the upload prompt.",
    authors: [{ name: "SSnowly", id: 0n }, { name: "HexCord", id: 0n }],
    tags: ["Utility"],
    settings,
    start() { document.addEventListener("drop", drop, true); },
    stop() { generation++; document.removeEventListener("drop", drop, true); }
});
