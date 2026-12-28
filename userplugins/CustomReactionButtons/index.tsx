// SPDX-License-Identifier: GPL-3.0-or-later
// Based on Endcord / CustomReactionButtons by rootpoi. Copyright 2024–2026 Vendicated and contributors.
import { addMessagePopoverButton, removeMessagePopoverButton } from "@api/MessagePopover";
import { definePluginSettings } from "@api/Settings";
import definePlugin, { OptionType } from "@utils/types";
import { ChannelStore, PermissionsBits, PermissionStore, RestAPI, showToast } from "@webpack/common";

const settings = definePluginSettings({
    shortcuts: {
        type: OptionType.STRING,
        description: "Use emoji=label separated by |. Supports <:name:id>. Up to six unique buttons.",
        default: "👍=Like|🎉=Celebrate",
        onChange: () => { if (running) register(); }
    }
});

const registered = new Set<string>();
let running = false;
function clear() {
    registered.forEach(key => removeMessagePopoverButton(key));
    registered.clear();
}

function register() {
    clear();
    const segmenter = new Intl.Segmenter();
    for (const pair of settings.store.shortcuts.split("|")) {
        const [emoji, label] = pair.split("=").map(v => v.trim());
        const custom = /^<a?:(\w{2,32}):(\d{15,21})>$/.exec(emoji);
        if (!custom && (emoji.length > 32 || !/[\p{Extended_Pictographic}\p{Regional_Indicator}]/u.test(emoji)
            || [...segmenter.segment(emoji)].length !== 1)) continue;
        const value = custom ? custom[1] + ":" + custom[2] : emoji;
        const key = "hc-react-" + value;
        if (registered.has(key)) continue;
        const icon = () => custom ? <img alt="" width={18} height={18} src={"https://cdn.discordapp.com/emojis/" + custom[2] + ".png"} /> : <span>{emoji}</span>;
        addMessagePopoverButton(key, message => {
            const channel = ChannelStore.getChannel(message.channel_id);
            if (!channel || !/^\d+$/.test(message.id) || !/^\d+$/.test(channel.id)) return null;
            if (channel.guild_id && !PermissionStore.can(PermissionsBits.ADD_REACTIONS, channel)) return null;
            return {
                icon,
                label: label || "React with " + value,
                async onClick() {
                    if (!registered.has(key)) return;
                    try {
                        await RestAPI.put({ url: "/channels/" + channel.id + "/messages/" + message.id
                            + "/reactions/" + encodeURIComponent(value) + "/@me" });
                    } catch {
                        showToast({ text: "Could not add that reaction.", variant: "critical" });
                    }
                }
            };
        }, icon);
        registered.add(key);
        if (registered.size >= 6) break;
    }
}

export default definePlugin({
    name: "CustomReactionButtons",
    description: "Add up to six labeled emoji shortcuts to the message hover menu.",
    authors: [{ name: "rootpoi", id: 0n }],
    tags: ["Reactions", "Chat"],
    dependencies: ["MessagePopoverAPI"],
    settings,
    start() { running = true; register(); },
    stop() { running = false; clear(); }
});
