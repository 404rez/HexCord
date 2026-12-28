// SPDX-License-Identifier: GPL-3.0-or-later
// Based on TestCord / AntiHackSpam by zfrancesck1. Copyright 2024–2026 Vendicated and contributors.
import { definePluginSettings } from "@api/Settings";
import definePlugin, { OptionType } from "@utils/types";
import { UserStore } from "@webpack/common";
import managedStyle from "./style.css?managed";

const settings = definePluginSettings({
    mentions: { type: OptionType.NUMBER, description: "Minimum distinct mentions. Everyone or here also qualifies.", default: 3 },
    files: { type: OptionType.NUMBER, description: "Attachment count that qualifies even without a link or image.", default: 3 },
    blacklist: { type: OptionType.STRING, description: "Comma-separated additional domains. Empty matches all links.", default: "" },
    allow: { type: OptionType.STRING, description: "Trusted domains separated by commas.", default: "discord.com,discord.gg" }
});

function matches(host: string, value: string) {
    return value.toLowerCase().split(",").some(raw => {
        const name = raw.trim();
        return name && (host === name || host.endsWith("." + name));
    });
}

export default definePlugin({
    name: "AntiHackSpam",
    description: "Hide local rows combining mass mentions with suspicious links or attachment bursts.",
    authors: [{ name: "zfrancesck1", id: 0n }],
    tags: ["Chat", "Privacy"],
    dependencies: ["MessageAccessoriesAPI"],
    settings,
    managedStyle,
    renderMessageAccessory({ message }) {
        const { mentions, files, blacklist, allow } = settings.use(["mentions", "files", "blacklist", "allow"]);
        if (!message || message.author?.id === UserStore.getCurrentUser()?.id) return null;
        const ids = new Set((message.content ?? "").match(/<@(?:!|&)?\d+>/g));
        if (!message.mentionEveryone && ids.size < Math.max(1, mentions)) return null;
        const attachments = message.attachments ?? [];
        const suspicious = attachments.length >= Math.max(1, files)
            || attachments.some(a => a.content_type?.startsWith("image/") || a.width)
            || (message.content.match(/https?:\/\/[^\s<>]+/gi) ?? []).some(link => {
                try {
                    const host = new URL(link).hostname.toLowerCase().replace(/\.$/, "");
                    return !matches(host, allow) && (!blacklist.trim() || matches(host, blacklist));
                } catch { return false; }
            });
        return suspicious ? <span hidden className="hc-hide-spam" /> : null;
    }
});
