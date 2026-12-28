/*
 * Vencord, a Discord client mod
 * Copyright (c) 2025 Vendicated and contributors
 * SPDX-License-Identifier: GPL-3.0-or-later
 */
// HexCord adaptation of Equicord src/equicordplugins/orbolayBridge/index.tsx
import definePlugin, { OptionType } from "@utils/types";
import { definePluginSettings } from "@api/Settings";
import { Button } from "@components/Button";
import { VoiceStateStore, UserStore, StreamerModeStore, GuildMemberStore, SelectedChannelStore, showToast } from "@webpack/common";
const settings = definePluginSettings({
    port: { type: OptionType.NUMBER, default: 6888, description: "Local Orbolay port for next connection" },
    controls: { type: OptionType.COMPONENT, component: () => <>
        <Button onClick={connect}>Share call roster with Orbolay</Button>
        <Button onClick={disconnect}>Disconnect</Button>
    </> }
});
let socket: WebSocket | undefined;
let enabled = false;
const members = new Set<string>();
function send(cmd: string, extra = {}) {
    if (socket?.readyState === WebSocket.OPEN) socket.send(JSON.stringify({ cmd, ...extra }));
}
function disconnect() {
    members.clear();
    send("CHANNEL_LEFT");
    socket?.close();
    socket = undefined;
}
function roster() {
    if (!socket || socket.readyState !== WebSocket.OPEN) return;
    if (StreamerModeStore.enabled) return disconnect();
    members.clear();
    const id = SelectedChannelStore.getVoiceChannelId();
    if (!id) return send("CHANNEL_LEFT");
    const states = Object.values(VoiceStateStore.getVoiceStatesForChannel(id) ?? {}).map((s: any) => {
        const user = UserStore.getUser(s.userId);
        members.add(s.userId);
        return { userId: s.userId, username: (s.guildId && GuildMemberStore.getNick(s.guildId, s.userId)) || user?.globalName || user?.username,
            avatarUrl: user?.avatar, channelId: id, deaf: s.deaf || s.selfDeaf, mute: s.mute || s.selfMute, streaming: s.selfStream, speaking: false };
    });
    send("CHANNEL_JOINED", { states });
}
function connect() {
    const port = settings.store.port;
    if (!enabled || StreamerModeStore.enabled || !Number.isInteger(port) || port < 1024 || port > 65535)
        return showToast({ text: "Enable the plugin, check the port and turn off streamer mode" });
    disconnect();
    try {
        const client = socket = new WebSocket("ws://127.0.0.1:" + port);
        client.onopen = () => {
            if (client !== socket || StreamerModeStore.enabled) return client.close();
            send("REGISTER_CONFIG", { userId: UserStore.getCurrentUser()?.id });
            roster();
        };
        client.onclose = () => { if (client === socket) { socket = undefined; members.clear(); showToast({ text: "Orbolay disconnected" }); } };
    } catch { showToast({ text: "Local Orbolay connection unavailable" }); }
}

export default definePlugin({
    name: "OrbolayBridge",
    description: "Send voice roster and speaking state to local Orbolay. Incoming commands and chat forwarding are disabled.",
    authors: [{ name: "SpikeHD", id: 0n }, { name: "HexCord", id: 0n }],
    tags: ["Voice"],
    settings,
    start() { enabled = true; },
    stop() { enabled = false; disconnect(); },
    flux: {
        LOGOUT: disconnect, STREAMER_MODE: disconnect,
        VOICE_STATE_UPDATES() { if (socket) queueMicrotask(roster); },
        SPEAKING({ userId, speakingFlags }) {
            if (members.has(userId) && !StreamerModeStore.enabled) send("VOICE_STATE_UPDATE", { state: { userId, speaking: speakingFlags === 1 } });
        }
    }
});
