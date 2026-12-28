// SPDX-License-Identifier: GPL-3.0-or-later
// Based on OpenCord / UserReact by x2b. Copyright 2024–2026 Vendicated and contributors.
import { definePluginSettings } from "@api/Settings";
import definePlugin, { OptionType } from "@utils/types";
import { ChannelStore, PermissionsBits, PermissionStore, RestAPI, showToast, UserStore } from "@webpack/common";

const settings = definePluginSettings({
    rules: { type: OptionType.STRING, description: "Separate word=emoji, @userID=emoji and #channelID=emoji rules with |.", default: "congrats=🎉|good morning=☀️" },
    own: { type: OptionType.BOOLEAN, description: "Suggest reactions on your own messages.", default: false }
});
const segmenter = new Intl.Segmenter();

export default definePlugin({
    name: "UserReact",
    description: "Suggest one-click reactions based on message content, channel or author rules.",
    authors: [{ name: "x2b", id: 0n }],
    tags: ["Chat", "Reactions"],
    dependencies: ["MessageAccessoriesAPI"],
    settings,
    renderMessageAccessory({ message }) {
        const { rules, own } = settings.use(["rules", "own"]);
        if (!message || !/^\d+$/.test(message.id) || !/^\d+$/.test(message.channel_id) || message.blocked) return null;
        if (!own && message.author.id === UserStore.getCurrentUser()?.id) return null;
        const suggestions = new Set<string>();
        for (const pair of rules.split("|").slice(0, 40)) {
            const [key, emoji] = pair.split("=").map(raw => raw.trim());
            if (!key || !emoji || emoji.length > 32 || !/\p{Extended_Pictographic}/u.test(emoji) || [...segmenter.segment(emoji)].length !== 1) continue;
            const hit = key.startsWith("@") ? key.slice(1) === message.author.id
                : key.startsWith("#") ? key.slice(1) === message.channel_id : message.content?.toLowerCase().includes(key.toLowerCase());
            if (hit) suggestions.add(emoji);
            if (suggestions.size === 3) break;
        }
        if (!suggestions.size) return null;
        return <div>{[...suggestions].map(emoji =>
            <button key={emoji} title={"React with " + emoji} style={{ padding: 4 }} onClick={async event => {
                const channel = ChannelStore.getChannel(message.channel_id);
                if (!channel || (channel.guild_id && !PermissionStore.can(PermissionsBits.ADD_REACTIONS, channel)))
                    return showToast({ text: "Reactions unavailable." });
                const button = event.currentTarget;
                button.disabled = true;
                try {
                    await RestAPI.put({ url: "/channels/" + message.channel_id + "/messages/" + message.id + "/reactions/" + encodeURIComponent(emoji) + "/@me" });
                } catch { showToast({ text: "Could not react.", variant: "critical" }); }
                finally { button.disabled = false; }
            }}>{emoji}</button>
        )}</div>;
    }
});
