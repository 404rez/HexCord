/*
 * TestCord adaptation for HexCord
 * Copyright (c) 2026 Vendicated and contributors
 * SPDX-License-Identifier: GPL-3.0-or-later
 */
import { definePluginSettings } from "@api/Settings";
import { GuildStore, SortedGuildStore } from "@webpack/common";
import definePlugin, { OptionType } from "@utils/types";

const settings = definePluginSettings({
    width: { type: OptionType.NUMBER, default: 180, min: 110, max: 260, description: "Server rail width in pixels", onChange: () => refresh() }
});
let style: HTMLStyleElement | undefined;
export function label(id: string, name: string) {
    if (!/^\d{1,20}$/.test(id)) return "";
    const text = [...name].map(c => "\\" + c.codePointAt(0)!.toString(16) + " ").join("");
    return '[data-list-item-id="guildsnav___' + id + '"]::after{content:"' + text + '"}';
}
function refresh() {
    if (!style) return;
    const width = Math.min(260, Math.max(110, settings.store.width || 180));
    const names = Object.values(GuildStore.getGuilds()).map(g => label(g.id, g.name));
    for (const folder of SortedGuildStore.getGuildFolders()) {
        if (folder.folderId) names.push(label(String(folder.folderId), folder.folderName || "Folder"));
    }
    style.textContent = '@media (min-width:1000px){[class*="guilds_"]:has([data-list-item-id^="guildsnav___"]){width:' + width + 'px!important}' +
        '[class*="listItem_"]:has([data-list-item-id^="guildsnav___"]){justify-content:flex-start!important;margin-left:10px}' +
        '[data-list-item-id^="guildsnav___"]{position:relative;overflow:visible!important}' +
        '[data-list-item-id^="guildsnav___"]::after{position:absolute;left:48px;top:50%;transform:translateY(-50%);white-space:nowrap;overflow:hidden;text-overflow:ellipsis;font-size:13px;font-weight:500;max-width:' +
        (width - 72) + 'px;color:var(--text-normal)}' + names.join("\n") + "}";
}

export default definePlugin({
    name: "DisplayServersAsChannels",
    description: "Add server and folder names beside their icons in a wider server rail.",
    authors: [{ name: "DevilBro", id: 0n }],
    tags: ["Utility", "Shortcuts"],
    settings,
    start() {
        style = document.createElement("style");
        document.head.append(style);
        GuildStore.addChangeListener(refresh);
        SortedGuildStore.addChangeListener(refresh);
        refresh();
    },
    stop() {
        GuildStore.removeChangeListener(refresh);
        SortedGuildStore.removeChangeListener(refresh);
        style?.remove();
        style = undefined;
    }
});
