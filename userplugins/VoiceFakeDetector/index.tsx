/*
 * Kittycord, a Discord client mod
 * Copyright (c) 2025 Vendicated and contributors
 * SPDX-License-Identifier: GPL-3.0-or-later
 */
// HexCord adaptation of Kittycord VoiceFakeDetector.
import definePlugin, { OptionType } from "@utils/types";
import { VoiceStateStore, SelectedChannelStore, UserStore, showToast } from "@webpack/common";
import { definePluginSettings } from "@api/Settings";
const settings = definePluginSettings({
    grace: { type: OptionType.SLIDER, markers: [1, 2, 3, 5, 10], description: "Ignore activity for this many seconds after a voice update", default: 3 },
    names: { type: OptionType.BOOLEAN, description: "Show participant name in the warning", default: false }
});
const last = new Map<string, number>(), shown = new Set<string>();
function clear() { last.clear(); shown.clear(); }

export default definePlugin({
    name: "VoiceFakeDetector",
    description: "Report potential mismatches between speaking events and self-mute or self-deafen in your call.",
    authors: [{ name: "Kittycord", id: 0n }, { name: "HexCord", id: 0n }],
    tags: ["Voice"],
    settings,
    flux: {
        LOGOUT: clear,
        VOICE_CHANNEL_SELECT: clear,
        VOICE_STATE_UPDATES({ voiceStates }) {
            const here = SelectedChannelStore.getVoiceChannelId();
            for (const s of voiceStates) {
                if (!here || here !== s.channelId || !(s.selfMute || s.selfDeaf)) {
                    last.delete(s.userId);
                    shown.delete(s.userId);
                } else last.set(s.userId, Date.now());
            }
        },
        SPEAKING({ userId, speakingFlags }: { userId: string; speakingFlags: number; }) {
            if (!(speakingFlags & 1) || userId === UserStore.getCurrentUser()?.id || shown.has(userId)) return;
            const s = VoiceStateStore.getVoiceStateForUser(userId);
            if (!s?.channelId || s.channelId !== SelectedChannelStore.getVoiceChannelId() || s.mute || s.suppress ||
                !(s.selfMute || s.selfDeaf) || Date.now() - (last.get(userId) ?? 0) < settings.store.grace * 1000) return;
            shown.add(userId);
            const who = settings.store.names && UserStore.getUser(userId)?.username || "A participant";
            showToast({ text: who + " has speaking activity while shown muted. Voice states may be delayed." });
        }
    },
    stop: clear
});
