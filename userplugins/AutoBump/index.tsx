// SPDX-License-Identifier: GPL-3.0-or-later
// Manual-send adaptation of AutoBump by feelslove (Kernixcord) and x2b (OpenCord/TestCord).
// Copyright (c) 2026 Vendicated and contributors.
import { showNotification } from "@api/Notifications";
import { definePluginSettings } from "@api/Settings";
import definePlugin, { OptionType } from "@utils/types";
import { ChannelRouter, ChannelStore, Menu, showToast, UserStore } from "@webpack/common";

const settings = definePluginSettings({
    channels: { type: OptionType.STRING, description: "Watch DISBOARD confirmations in these channel IDs, separated by commas or spaces. Right-click a channel to toggle.", default: "" },
    confirmation: { type: OptionType.STRING, description: "Success phrase shown by DISBOARD in your language.", default: "Bump done" }
});

const cooldown = 120 * 60 * 1000;
const timers = new Map<string, { due: number; timer: ReturnType<typeof setTimeout>; }>();
let epoch = 0;
function clear() {
    epoch++;
    timers.forEach(row => clearTimeout(row.timer));
    timers.clear();
}
function watchlist() {
    return new Set(settings.store.channels.split(/[\s,]+/).filter(Boolean));
}
function cancel(channel: string) {
    clearTimeout(timers.get(channel)?.timer);
    timers.delete(channel);
}
function schedule(channel: string) {
    const user = UserStore.getCurrentUser()?.id;
    if (!user || !watchlist().has(channel) || !ChannelStore.getChannel(channel)?.guild_id) return;
    cancel(channel);
    const ticket = epoch;
    const active = () => ticket === epoch && user === UserStore.getCurrentUser()?.id && watchlist().has(channel) && ChannelStore.getChannel(channel)?.guild_id;
    const timer = setTimeout(() => {
        timers.delete(channel);
        if (!active()) return;
        void showNotification({
            title: "DISBOARD cooldown elapsed", body: "Click to open the channel and review /bump.", noPersist: true,
            onClick: () => { if (active()) ChannelRouter.transitionToChannel(channel); }
        }).catch(() => { if (active()) showToast({ text: "DISBOARD cooldown elapsed." }); });
    }, cooldown);
    timers.set(channel, { timer, due: Date.now() + cooldown });
}

export default definePlugin({
    name: "AutoBump",
    description: "Track DISBOARD confirmations in selected channels and get a two-hour reminder to bump manually while Discord stays open.",
    tags: ["Servers", "Utility"],
    authors: [{ name: "feelslove", id: 0n }, { name: "x2b", id: 0n }],
    settings,
    contextMenus: {
        "channel-context"(children, { channel }) {
            if (!channel?.guild_id || channel.type !== 0) return;
            const id = channel.id;
            const list = watchlist();
            const due = timers.get(id)?.due;
            children.push(<Menu.MenuItem id="hc-bump" label="DISBOARD reminders">
                <Menu.MenuCheckboxItem id="hc-bump-track" label="Track successful bumps" checked={list.has(id)} action={() => {
                    if (list.delete(id)) cancel(id);
                    else list.add(id);
                    settings.store.channels = [...list].join(", ");
                }} />
                {list.has(id) && <Menu.MenuItem id="hc-bump-start" label="I just bumped · start two hours" action={() => schedule(id)} />}
                {due && <Menu.MenuItem id="hc-bump-stop" label={"Cancel reminder at " + new Date(due).toLocaleTimeString()} action={() => cancel(id)} />}
            </Menu.MenuItem>);
        }
    },
    flux: {
        MESSAGE_CREATE({ message, optimistic }) {
            if (optimistic || message?.author?.id !== "302050872383242240" || !message.author.bot) return;
            const phrase = settings.store.confirmation.trim().toLowerCase();
            const texts = [message.content, ...(message.embeds ?? []).map(embed => embed.description)];
            if (phrase && texts.some(value => typeof value === "string" && value.toLowerCase().includes(phrase))) schedule(message.channel_id);
        },
        LOGOUT: clear,
        CHANNEL_DELETE({ channel }) { if (channel?.id) cancel(channel.id); }
    },
    stop: clear
});
