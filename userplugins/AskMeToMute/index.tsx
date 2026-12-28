/*
 * Vencord, a Discord client mod
 * Copyright (c) 2024 Vendicated and contributors
 * SPDX-License-Identifier: GPL-3.0-or-later
 */
// HexCord adaptation of Kernixcord AskMeToMute.
import definePlugin, { OptionType } from "@utils/types";
import { SelectedChannelStore, UserStore, MediaEngineStore, showToast } from "@webpack/common";
import { findByPropsLazy } from "@webpack";
const actions = findByPropsLazy("toggleSelfMute", "toggleSelfDeaf");
let mutedRoom: string | undefined;
function clear() { mutedRoom = undefined; }

export default definePlugin({
    name: "AskMeToMute",
    description: "Stay locally muted after a moderator mutes you. Your microphone stays off until you unmute it yourself.",
    authors: [{ name: "feelslove", id: 0n }, { name: "HexCord", id: 0n }],
    tags: ["Voice"],
    flux: {
        LOGOUT: clear,
        VOICE_CHANNEL_SELECT: clear,
        VOICE_STATE_UPDATES({ voiceStates }) {
            const id = UserStore.getCurrentUser()?.id;
            const room = SelectedChannelStore.getVoiceChannelId();
            const me = voiceStates.find(s => s.userId === id);
            if (!id || !room || !me?.guildId || me.channelId !== room) return;
            if (!me.mute) return clear();
            if (mutedRoom === room) return;
            mutedRoom = room;
            if (me.selfMute || MediaEngineStore.isSelfMute() || MediaEngineStore.isSelfDeaf()) return;
            actions.toggleSelfMute({ playSoundEffect: true });
            showToast({ text: "Self-mute is on. Unmute manually after server mute ends." });
        }
    },
    stop: clear
});
