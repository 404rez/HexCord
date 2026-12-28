/*
 * Vencord, a Discord client mod
 * Copyright (c) 2024 Vendicated and contributors
 * SPDX-License-Identifier: GPL-3.0-or-later
 */
// HexCord adaptation of Equicord VoiceRejoin.
import definePlugin, { OptionType } from "@utils/types";
import { ChannelStore, SelectedChannelStore, UserStore, VoiceStateStore, PermissionStore, PermissionsBits } from "@webpack/common";
import { definePluginSettings } from "@api/Settings";
import { findByPropsLazy } from "@webpack";
import { showNotification } from "@api/Notifications";

const actions = findByPropsLazy("selectVoiceChannel", "selectChannel");
const settings = definePluginSettings({
    auto: { type: OptionType.BOOLEAN, default: false, description: "Rejoin automatically without a notification" },
    dm: { type: OptionType.BOOLEAN, default: false, description: "Only resume private calls" },
    delay: { type: OptionType.SLIDER, markers: [1, 3, 5, 10, 15], default: 5, description: "Delay before checking (seconds)" },
    expiry: { type: OptionType.SLIDER, markers: [30, 60, 120, 300], default: 120, description: "Forget calls older than this many seconds" }
});
const key = "hc-resume-call";
let timer: ReturnType<typeof setTimeout> | undefined;
let generation = 0;
function save() {
    const owner = UserStore.getCurrentUser()?.id;
    const id = SelectedChannelStore.getVoiceChannelId();
    if (owner && id) sessionStorage.setItem(key, [owner, id, Date.now()].join(":"));
}
function cancel() {
    generation++;
    clearTimeout(timer);
    sessionStorage.removeItem(key);
}
function resume() {
    const data = sessionStorage.getItem(key);
    if (!data || !UserStore.getCurrentUser()) return;
    const [owner, id, time] = data.split(":");
    cancel();
    const ticket = generation;
    function valid() {
        if (ticket !== generation || owner !== UserStore.getCurrentUser()?.id || SelectedChannelStore.getVoiceChannelId() ||
            !Number.isFinite(+time) || Date.now() - +time > settings.store.expiry * 1000) return false;
        const c = ChannelStore.getChannel(id);
        if (!c || ![1, 2, 3].includes(c.type) || (c.guild_id && (settings.store.dm ||
            !PermissionStore.can(PermissionsBits.VIEW_CHANNEL, c) || !PermissionStore.can(PermissionsBits.CONNECT, c)))) return false;
        return Object.keys(VoiceStateStore.getVoiceStatesForChannel(id) ?? {}).some(uid => uid !== owner);
    }
    timer = setTimeout(() => {
        if (!valid()) return;
        if (settings.store.auto) actions.selectVoiceChannel(id);
        else void showNotification({ title: "Resume voice call?", body: "Click to rejoin your previous call.", noPersist: true,
            onClick() { if (valid()) actions.selectVoiceChannel(id); }
        });
    }, Math.max(1, settings.store.delay) * 1000);
}

export default definePlugin({
    name: "VoiceRejoin",
    description: "Offer to resume a recent active call after a Discord reload, with optional automatic reconnection.",
    authors: [{ name: "omaw and keircn", id: 0n }, { name: "HexCord", id: 0n }],
    tags: ["Voice"],
    settings,
    flux: {
        CONNECTION_OPEN: resume,
        VOICE_CHANNEL_SELECT({ channelId }) { if (channelId) cancel(); },
        LOGOUT: cancel
    },
    start() { window.addEventListener("pagehide", save); resume(); },
    stop() { window.removeEventListener("pagehide", save); cancel(); }
});
