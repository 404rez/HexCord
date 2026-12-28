/*
 * Vencord, a Discord client mod
 * Copyright (c) 2026 Vendicated and contributors
 * SPDX-License-Identifier: GPL-3.0-or-later
 */
// HexCord adaptation of Equicord src/equicordplugins/openInMpv/index.tsx
import definePlugin, { OptionType, PluginNative } from "@utils/types";
import { definePluginSettings } from "@api/Settings";
import { Menu, showToast } from "@webpack/common";
import { valid } from "./url";
const settings = definePluginSettings({
    loop: { type: OptionType.BOOLEAN, default: false, description: "Loop playback" }
});
async function open(url: string) {
    if (!confirm("Open this attachment in mpv? Its signed link will be visible to local processes.")) return;
    try {
        const api = VencordNative.pluginHelpers?.OpenInMpv as PluginNative<typeof import("./native")> | undefined;
        if (!api) throw Error();
        await api.play(url, settings.store.loop);
    } catch { showToast({ text: "Install mpv in Program Files\\mpv or a supported system location" }); }
}
function menu(children: any[], props: any) {
    const urls = new Set<string>([props.itemSrc, props.src, props.itemHref, props.mediaItem?.url, ...(props.message?.attachments ?? []).map((a: any) => a.url)].filter(valid));
    let i = 0;
    for (const url of urls) {
        const id = "hc-mpv-" + ++i;
        children.push(<Menu.MenuItem id={id} key={id} label={"Open in mpv · " + new URL(url).pathname.split("/").pop()} action={() => open(url)}/>);
    }
}

export default definePlugin({
    name: "OpenInMpv",
    description: "Open Discord video attachments in a local mpv installation from a message or media menu.",
    authors: [{ name: "greyxp1", id: 0n }, { name: "HexCord", id: 0n }],
    tags: ["Media"],
    settings,
    contextMenus: { "message": menu, "image-context": menu }
});
