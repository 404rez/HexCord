/*
 * Vencord, a Discord client mod
 * Copyright (c) 2026 Vendicated and contributors
 * SPDX-License-Identifier: GPL-3.0-or-later
 */
// HexCord adaptation of Equicord WaitForSlot.
import definePlugin, { OptionType } from "@utils/types";
import { ChannelStore, Menu, PermissionStore, PermissionsBits, SelectedChannelStore, VoiceStateStore } from "@webpack/common";
import { findByPropsLazy } from "@webpack";
import { definePluginSettings } from "@api/Settings";
import { showNotification } from "@api/Notifications";

const actions = findByPropsLazy("selectVoiceChannel", "selectChannel");
const settings = definePluginSettings({
    autoJoin: { type: OptionType.BOOLEAN, description: "Join when available if not already in a call", default: false }
});
let waiting: string | undefined, generation = 0;
function clear() { generation++; waiting = undefined; }
function available(id: string) {
    const channel = ChannelStore.getChannel(id);
    return channel?.type === 2 && PermissionStore.can(PermissionsBits.VIEW_CHANNEL, channel) &&
        PermissionStore.can(PermissionsBits.CONNECT, channel) &&
        (!channel.userLimit || Object.keys(VoiceStateStore.getVoiceStatesForChannel(id) ?? {}).length < channel.userLimit);
}
function refresh() {
    if (!waiting || !available(waiting)) return;
    const id = waiting;
    waiting = undefined;
    const ticket = generation;
    if (settings.store.autoJoin && !SelectedChannelStore.getVoiceChannelId()) actions.selectVoiceChannel(id);
    else void showNotification({
        title: "Voice slot available", body: "Click to join " + ChannelStore.getChannel(id).name, noPersist: true,
        onClick() { if (generation === ticket && available(id)) actions.selectVoiceChannel(id); }
    });
}

export default definePlugin({
    name: "WaitForSlot",
    description: "Right-click a full voice channel to wait for an opening. Click its notification to join or opt into automatic joining.",
    authors: [{ name: "omaw and prism", id: 0n }, { name: "HexCord", id: 0n }],
    tags: ["Voice"],
    settings,
    contextMenus: {
        "channel-context"(children, { channel }) {
            if (channel?.type !== 2 || !channel.userLimit || !PermissionStore.can(PermissionsBits.CONNECT, channel)
                || !PermissionStore.can(PermissionsBits.VIEW_CHANNEL, channel) || available(channel.id)) return;
            children.push(<Menu.MenuCheckboxItem id="hc-slot" label="Wait for a slot" checked={waiting === channel.id}
                action={() => { generation++; waiting = waiting === channel.id ? undefined : channel.id; refresh(); }}/>);
        }
    },
    flux: {
        LOGOUT: clear,
        VOICE_STATE_UPDATES() { if (waiting) queueMicrotask(refresh); }
    },
    stop: clear
});
