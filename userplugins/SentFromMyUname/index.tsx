// SPDX-License-Identifier: GPL-3.0-or-later
// Based on TestCord / SentFromMyUname by x2b. Copyright 2024–2026 Vendicated and contributors.
import { definePluginSettings } from "@api/Settings";
import definePlugin, { OptionType } from "@utils/types";
import { isPluginEnabled } from "@api/PluginManager";

const settings = definePluginSettings({
    channels: { type: OptionType.STRING, description: "Exact channel IDs separated by commas. Empty signs nothing.", default: "" },
    client: { type: OptionType.BOOLEAN, description: "Add the client type (desktop or browser).", default: false }
});

function platform() {
    const ua = navigator.userAgent;
    if (/Android/i.test(ua)) return "Android device";
    if (/iPhone|iPad/i.test(ua)) return "iOS device";
    if (/Windows/i.test(ua)) return "Windows PC";
    if (/Macintosh/i.test(ua)) return "Mac";
    if (/CrOS/i.test(ua)) return "Chromebook";
    if (/Linux/i.test(ua)) return "Linux machine";
    return "device";
}

export default definePlugin({
    name: "SentFromMyUname",
    description: "Append a platform signature in selected channels. Use nouname to skip one message.",
    authors: [{ name: "x2b", id: 0n }],
    tags: ["Chat", "Utility"],
    settings,
    dependencies: ["MessageEventsAPI"],
    onBeforeMessageSend(channel, msg) {
        if (!msg.content?.trim() || !settings.store.channels.split(",").some(id => id.trim() === channel)) return;
        if (msg.content.startsWith("nouname ")) {
            if (msg.content.slice(8).trim()) msg.content = msg.content.slice(8);
            return;
        }
        if (isPluginEnabled("Signature") || /^\s*\/|\x60\x60\x60/.test(msg.content)) return;
        const client = settings.store.client ? (/Electron\//i.test(navigator.userAgent) ? " · desktop" : " · browser") : "";
        const suffix = "\n-# Sent from my " + platform() + client;
        if (msg.content.length + suffix.length <= 2000 && !msg.content.endsWith(suffix)) msg.content += suffix;
    }
});
