/*
 * Vencord, a Discord client mod
 * Copyright (c) 2026 Vendicated and contributors
 * SPDX-License-Identifier: GPL-3.0-or-later
 */
// HexCord adaptation of evencord NoDMWhileStreaming.
import definePlugin, { OptionType } from "@utils/types";
import { ApplicationStreamingStore, ChannelStore, SelectedChannelStore, StreamerModeStore } from "@webpack/common";
import { definePluginSettings } from "@api/Settings";
const settings = definePluginSettings({
    groups: { type: OptionType.BOOLEAN, description: "Also hide group conversations", default: true, onChange: update },
    streamer: { type: OptionType.BOOLEAN, description: "Also hide when Streamer Mode is on", default: false, onChange: update }
});
let style: HTMLStyleElement | undefined;
function update() {
    if (!style) return;
    if (!(ApplicationStreamingStore.getCurrentUserActiveStream() || settings.store.streamer && StreamerModeStore.enabled)) {
        style.textContent = "";
        return;
    }
    const rules = settings.store.groups ? ['[class*="privateChannels_"] [class*="channel_"]:has(a[href^="/channels/@me/"])']
        : Object.values(ChannelStore.getMutablePrivateChannels()).filter(c => c.type === 1 && /^\d+$/.test(c.id))
            .map(c => '[class*="privateChannels_"] [class*="channel_"]:has(a[href="/channels/@me/' + c.id + '"])');
    const channel = ChannelStore.getChannel(SelectedChannelStore.getChannelId());
    if (channel && (channel.type === 1 || channel.type === 3 && settings.store.groups))
        rules.push('[class*="chatContent_"]', '[class*="chat_"] [class*="title_"]', '[class*="userProfileOuter_"]');
    style.textContent = rules.length ? rules.join(",") + "{visibility:hidden!important}" : "";
}
const stores = () => [ApplicationStreamingStore, ChannelStore, SelectedChannelStore, StreamerModeStore];

export default definePlugin({
    name: "NoDMWhileStreaming",
    description: "Hide direct conversations in the sidebar while sharing your screen. Optionally hide group conversations.",
    authors: [{ name: "EvenCord contributors", id: 0n }, { name: "HexCord", id: 0n }],
    tags: ["Privacy"],
    settings,
    start() {
        style ??= document.createElement("style");
        document.head.append(style);
        for (const store of stores()) store.addChangeListener(update);
        update();
    },
    stop() {
        for (const store of stores()) store.removeChangeListener(update);
        style?.remove();
        style = undefined;
    }
});
