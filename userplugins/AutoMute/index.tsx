/*
 * Vencord, a Discord client mod
 * Copyright (c) 2024 Vendicated and contributors
 * SPDX-License-Identifier: GPL-3.0-or-later
 */
// HexCord adaptation of TestCord AutoMute.
import definePlugin, { OptionType } from "@utils/types";
import { SelectedChannelStore, MediaEngineStore, VoiceStateStore, UserStore, RelationshipStore, showToast } from "@webpack/common";
import { findByPropsLazy } from "@webpack";
import { definePluginSettings } from "@api/Settings";

const actions = findByPropsLazy("toggleSelfMute");
const settings = definePluginSettings({
    silence: { type: OptionType.BOOLEAN, description: "Mute after silence", default: true, onChange: schedule },
    delay: { type: OptionType.SLIDER, markers: [30, 60, 120, 300, 600], default: 300, description: "Seconds of silence", onChange: schedule },
    strangers: { type: OptionType.BOOLEAN, description: "Mute when a non-friend joins", default: false }
});
let active = false, speaking = false;
let timer: ReturnType<typeof setTimeout> | undefined;
let known = new Set<string>();
let room: string | undefined;
function mute() {
    if (active && room && SelectedChannelStore.getVoiceChannelId() === room && !MediaEngineStore.isSelfMute()) {
        actions.toggleSelfMute();
        showToast({ text: "AutoMute muted your microphone." });
    }
}
function schedule() {
    clearTimeout(timer);
    if (active && room && !speaking && settings.store.silence && !MediaEngineStore.isSelfMute())
        timer = setTimeout(mute, Math.max(30, settings.store.delay) * 1000);
}
function refresh() {
    if (!active) return;
    const id = SelectedChannelStore.getVoiceChannelId() || undefined;
    const now = new Set(id ? Object.keys(VoiceStateStore.getVoiceStatesForChannel(id) ?? {}) : []);
    if (id !== room) { room = id; speaking = false; schedule(); }
    else if (settings.store.strangers && Array.from(now).some(uid => !known.has(uid) &&
        uid !== UserStore.getCurrentUser()?.id && !UserStore.getUser(uid)?.bot && !RelationshipStore.isFriend(uid))) mute();
    known = now;
}
function reset() { room = undefined; known.clear(); clearTimeout(timer); speaking = false; }

export default definePlugin({
    name: "AutoMute",
    description: "Mute your microphone after silence or when someone outside your friends list joins your call.",
    authors: [{ name: "x2b", id: 0n }, { name: "HexCord", id: 0n }],
    tags: ["Voice"],
    settings,
    start() { active = true; refresh(); },
    stop() { active = false; reset(); },
    flux: {
        LOGOUT: reset,
        VOICE_CHANNEL_SELECT() { queueMicrotask(refresh); },
        VOICE_STATE_UPDATES() { queueMicrotask(refresh); },
        AUDIO_TOGGLE_SELF_MUTE() { queueMicrotask(schedule); },
        SPEAKING({ userId, speakingFlags }: { userId: string; speakingFlags: number; }) {
            if (userId === UserStore.getCurrentUser()?.id) { speaking = !!(speakingFlags & 1); schedule(); }
        }
    }
});
