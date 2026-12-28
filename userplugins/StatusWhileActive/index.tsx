// HexCord adaptation of Endcord · src/plugins/statusWhileActive.desktop/index.ts
/*
 * Endcord, a Discord client mod
 * Copyright (c) 2024 Vendicated and contributors
 * SPDX-License-Identifier: GPL-3.0-or-later
 */

import { definePluginSettings } from "@api/Settings";
import { VoiceState } from "@vencord/discord-types";
import definePlugin, { OptionType } from "@utils/types";
import { UserStore, VoiceStateStore } from "@webpack/common";

import { presence, resetPresence } from "../../prismdock/presence10";

let connected = false;
function sync() {
    const id = UserStore.getCurrentUser()?.id;
    const active = !!id && !!VoiceStateStore.getVoiceStateForUser(id)?.channelId;
    if (active !== connected) {
        connected = active;
        void presence("voice", active ? settings.store.statusToSet : undefined);
    }
}

const settings = definePluginSettings({
    statusToSet: {
        type: OptionType.SELECT,
        restartNeeded: true,
        description: "Status to set while in a voice channel.",
        options: [
            {
                label: "Online",
                value: "online",
            },
            {
                label: "Idle",
                value: "idle",
            },
            {
                label: "Do Not Disturb",
                value: "dnd",
                default: true
            },
            {
                label: "Invisible",
                value: "invisible",
            }
        ]
    }
});

export default definePlugin({
    name: "StatusWhileActive",
    description: "Automatically updates your online status when in a voice channel.",
    tags: ["Activity", "Customisation", "Voice"],
    authors: [{ name: "rootpoi", id: 0n }, { name: "ewlle", id: 0n }],
    settings,
    dependencies: ["UserSettingsAPI"],
    start: sync,
    stop() { connected = false; void presence("voice"); },
    flux: {
        CONNECTION_OPEN: sync,
        LOGOUT() { connected = false; resetPresence(); },
        VOICE_STATE_UPDATES({ voiceStates }: { voiceStates: VoiceState[]; }) {
            const id = UserStore.getCurrentUser()?.id;
            const state = voiceStates.find(entry => entry.userId === id);
            if (!state || !!state.channelId === connected) return;
            connected = !!state.channelId;
            void presence("voice", connected ? settings.store.statusToSet : undefined);
        }
    }
});
