/*
 * Kittycord, a Discord client mod
 * Copyright (c) 2026 Vendicated and contributors
 * SPDX-License-Identifier: GPL-3.0-or-later
 */
// HexCord adaptation of Kittycord FollowMajority.
import definePlugin, { OptionType } from "@utils/types";
import { ChannelStore, SelectedChannelStore, VoiceStateStore, PermissionsBits, PermissionStore, UserStore, Menu } from "@webpack/common";
import { definePluginSettings } from "@api/Settings";
import { findByPropsLazy } from "@webpack";
import { showNotification } from "@api/Notifications";
import { isPluginEnabled } from "@api/PluginManager";
const actions = findByPropsLazy("selectVoiceChannel", "selectChannel");
function valid(from: string, id: string) {
    const channel = ChannelStore.getChannel(id);
    return from !== id && SelectedChannelStore.getVoiceChannelId() === from && channel?.type === 2 &&
        channel.guild_id === ChannelStore.getChannel(from)?.guild_id && !channel.isNSFW() &&
        PermissionStore.can(PermissionsBits.VIEW_CHANNEL, channel) && PermissionStore.can(PermissionsBits.CONNECT, channel) &&
        (!channel.userLimit || Object.keys(VoiceStateStore.getVoiceStatesForChannel(id) ?? {}).length < channel.userLimit);
}

const settings = definePluginSettings({
    threshold: { type: OptionType.SLIDER, markers: [51, 60, 75, 90, 100], default: 60, description: "Percentage of other participants moving" },
    auto: { type: OptionType.BOOLEAN, default: false, description: "Move without asking when the threshold is reached" }
});
let snapshot: string[] = [], room = "", active = false, ticket = 0;
function reset() { room = ""; snapshot = []; ticket++; }
function sync() {
    if (!active) return;
    const id = SelectedChannelStore.getVoiceChannelId();
    if (!id) return reset();
    const users = Object.keys(VoiceStateStore.getVoiceStatesForChannel(id) ?? {}).filter(u => u !== UserStore.getCurrentUser()?.id);
    if (room !== id) { reset(); room = id; snapshot = users; return; }
    if (snapshot.length >= 2 && !isPluginEnabled("FollowVoiceUser")) {
        const counts = new Map<string, number>();
        for (const uid of snapshot) {
            const to = VoiceStateStore.getVoiceStateForUser(uid)?.channelId;
            if (to && to !== id) counts.set(to, (counts.get(to) ?? 0) + 1);
        }
        for (const [to, n] of counts) {
            if (n * 100 < settings.store.threshold * snapshot.length || !valid(id, to)) continue;
            const key = ++ticket;
            if (settings.store.auto) actions.selectVoiceChannel(to);
            else void showNotification({ title: "Voice group moved", body: "Click to join " + ChannelStore.getChannel(to).name, noPersist: true,
                onClick() { if (ticket === key && valid(id, to)) actions.selectVoiceChannel(to); } });
            snapshot = users;
            break;
        }
    }
    if (users.length >= snapshot.length || users.some(u => !snapshot.includes(u))) snapshot = users;
}
let timer: ReturnType<typeof setTimeout> | undefined;
function changed() {
    sync();
    clearTimeout(timer);
    timer = setTimeout(() => { reset(); sync(); }, 12000);
}

export default definePlugin({
    name: "FollowMajority",
    description: "Offer to move with your call when a majority changes rooms in the same server. Optional automatic joining.",
    authors: [{ name: "Kittycord", id: 0n }, { name: "HexCord", id: 0n }],
    tags: ["Voice"],
    settings,
    start() { active = true; sync(); },
    flux: {
        LOGOUT: reset,
        VOICE_STATE_UPDATES() { if (active && SelectedChannelStore.getVoiceChannelId()) queueMicrotask(() => { if (active) changed(); }); },
        VOICE_CHANNEL_SELECT() { queueMicrotask(sync); }
    },
    stop() { active = false; clearTimeout(timer); reset(); }
});
