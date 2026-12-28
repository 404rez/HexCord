// HexCord port of Endcord / src/plugins/antiSnitch/index.tsx
/*
 * Endcord, a Discord client mod
 * Copyright (c) 2026 Vendicated and contributors
 * SPDX-License-Identifier: GPL-3.0-or-later
 */
import definePlugin, { OptionType } from "@utils/types";
import { definePluginSettings } from "@api/Settings";
import { Menu, PresenceStore, RelationshipStore, SelectedChannelStore, StreamerModeStore, UserStore, showToast } from "@webpack/common";

const settings = definePluginSettings({
    volume: { type: OptionType.NUMBER, default: 0, description: "Chime volume 0–100. Zero disables sound." },
    interval: { type: OptionType.NUMBER, default: 60, description: "Minimum seconds between alerts per friend" }
});
const friends = new Map<string, number>();
let audio: AudioContext | undefined;
function clear() {
    friends.clear();
    if (audio) void audio.close().catch(() => undefined);
    audio = undefined;
}
function chime() {
    if (!(settings.store.volume > 0) || !audio || audio.state !== "running") return;
    const gain = audio.createGain(), tone = audio.createOscillator();
    gain.gain.value = Math.min(100, settings.store.volume) / 800;
    gain.gain.exponentialRampToValueAtTime(0.0001, audio.currentTime + 0.18);
    tone.frequency.value = 620;
    tone.connect(gain); gain.connect(audio.destination);
    tone.onended = () => { tone.disconnect(); gain.disconnect(); };
    tone.start(); tone.stop(audio.currentTime + 0.2);
}

export default definePlugin({
    name: "AntiSnitch",
    description: "Choose friends for typing alerts in your current channel, with optional sound and a per-person cooldown.",
    authors: [{ name: "rootpoi", id: 0n }, { name: "HexCord", id: 0n }],
    tags: ["Friends"],
    settings,
    contextMenus: { "user-context"(items, { user }) {
        if (!user || !RelationshipStore.isFriend(user.id)) return;
        items.push(<Menu.MenuCheckboxItem id="hc-typing-alert" label="Typing alert this session" checked={friends.has(user.id)}
            action={() => {
                if (friends.has(user.id)) friends.delete(user.id);
                else {
                    friends.set(user.id, 0);
                    if (settings.store.volume > 0 && typeof AudioContext !== "undefined") {
                        audio ??= new AudioContext();
                        void audio.resume().catch(() => undefined);
                    }
                }
            }}/>);
    } },
    flux: {
        LOGOUT: clear,
        RELATIONSHIP_REMOVE({ relationship }) { friends.delete(relationship?.id); },
        TYPING_START({ channelId, userId }) {
            const last = friends.get(userId);
            if (StreamerModeStore.enabled || last == null || channelId !== SelectedChannelStore.getChannelId() || !RelationshipStore.isFriend(userId) ||
                PresenceStore.getStatus(UserStore.getCurrentUser()?.id) === "dnd" || Date.now() - last < Math.max(10, settings.store.interval) * 1000) return;
            friends.set(userId, Date.now());
            showToast({ text: (UserStore.getUser(userId)?.username ?? "Friend") + " is typing" });
            chime();
        }
    },
    stop: clear
});
