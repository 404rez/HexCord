/*
 * Vencord, a Discord client mod
 * Copyright (c) 2024 Vendicated and contributors
 * SPDX-License-Identifier: GPL-3.0-or-later
 */
// HexCord adaptation of OpenCord VideoStartNotifier.

import { definePluginSettings } from "@api/Settings";
import definePlugin, { OptionType } from "@utils/types";
import { ChannelStore, SelectedChannelStore, VoiceStateStore } from "@webpack/common";

const videoStates = new Map<string, boolean>();
let audio: AudioContext | undefined;
function playNotification(enabled: boolean) {
    audio ??= new AudioContext();
    const tone = audio.createOscillator(), gain = audio.createGain();
    tone.frequency.value = enabled ? 650 : 430;
    gain.gain.value = 0.045;
    gain.gain.exponentialRampToValueAtTime(0.001, audio.currentTime + 0.16);
    tone.connect(gain).connect(audio.destination);
    tone.start();
    tone.stop(audio.currentTime + 0.17);
}
function seed() {
    videoStates.clear();
    const id = SelectedChannelStore.getVoiceChannelId();
    if (id) for (const state of Object.values(VoiceStateStore.getVoiceStatesForChannel(id) ?? {}))
        videoStates.set(state.userId, state.selfVideo);
}
const settings = definePluginSettings({
    playInPrivate: {
        type: OptionType.BOOLEAN,
        description: "Play notification sound in private voice calls (DMs)",
        default: true
    },
    playInServer: {
        type: OptionType.BOOLEAN,
        description: "Play notification sound in server voice channels",
        default: true
    }
});

export default definePlugin({
    name: "VideoStartNotifier",
    description: "Play short high and low tones when cameras turn on and off in calls.",
    tags: ["Voice", "Notifications"],
    authors: [{ name: "x2b", id: 0n }],
    settings,

    start: seed,
    flux: (() => {
        return {
            VOICE_CHANNEL_SELECT: seed,
            LOGOUT() { videoStates.clear(); },
            VOICE_STATE_UPDATES: ({ voiceStates }: { voiceStates: Array<{ userId: string, channelId: string, selfVideo?: boolean; }>; }) => {
                const currentChannelId = SelectedChannelStore.getVoiceChannelId();
                if (!currentChannelId) return;

                const currentChannel = ChannelStore.getChannel(currentChannelId);
                if (!currentChannel) return;

                const isPrivateChannel = currentChannel.type === 1 || currentChannel.type === 3;

                if ((isPrivateChannel && !settings.store.playInPrivate) ||
                    (!isPrivateChannel && !settings.store.playInServer)) {
                    return;
                }

                voiceStates.forEach(state => {
                    if (state.channelId !== currentChannelId) {
                        // User left the watched channel (or moved elsewhere) — drop stale entry
                        videoStates.delete(state.userId);
                        return;
                    }

                    const prevVideoState = videoStates.get(state.userId);
                    if (state.selfVideo !== undefined && prevVideoState !== undefined && prevVideoState !== state.selfVideo) {
                        playNotification(state.selfVideo);
                    }
                    videoStates.set(state.userId, state.selfVideo ?? false);
                });
            }
        };
    })(),

    stop() {
        void audio?.close();
        audio = undefined;
        videoStates.clear();
    },
});
