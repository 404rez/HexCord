/*
 * Vencord, a Discord client mod
 * Copyright (c) 2026 Vendicated and contributors
 * SPDX-License-Identifier: GPL-3.0-or-later
 */
// HexCord adaptation of TestCord AutoDisconnect.
import definePlugin, { OptionType } from "@utils/types";
import { Menu, SelectedChannelStore, UserStore, VoiceStateStore, showToast } from "@webpack/common";
import { findByPropsLazy } from "@webpack";

const actions = findByPropsLazy("selectVoiceChannel", "selectChannel");
let target: string | undefined, room: string | undefined;
function clear() { target = room = undefined; }

export default definePlugin({
    name: "AutoDisconnect",
    description: "Right-click a user to leave your current call automatically if they join. Resets on leaving.",
    authors: [{ name: "x2b", id: 0n }, { name: "HexCord", id: 0n }],
    tags: ["Voice"],
    contextMenus: {
        "user-context"(children, { user }) {
            const id = SelectedChannelStore.getVoiceChannelId();
            if (!id || !user || user.id === UserStore.getCurrentUser()?.id ||
                (target !== user.id && VoiceStateStore.getVoiceStateForUser(user.id)?.channelId === id)) return;
            children.push(<Menu.MenuCheckboxItem id="hc-leave-if-joined" label="Leave call if this user joins"
                checked={target === user.id} action={() => {
                    if (target === user.id || SelectedChannelStore.getVoiceChannelId() !== id) clear();
                    else { room = id; target = user.id; }
                }}/>);
        }
    },
    flux: {
        LOGOUT: clear,
        VOICE_CHANNEL_SELECT({ channelId }) { if (channelId !== room) clear(); },
        VOICE_STATE_UPDATES({ voiceStates }) {
            if (!target || !room || !voiceStates.some(s => s.userId === target && s.channelId === room)) return;
            queueMicrotask(() => {
                if (!target || !room || SelectedChannelStore.getVoiceChannelId() !== room ||
                    VoiceStateStore.getVoiceStateForUser(target)?.channelId !== room) return;
                clear();
                actions.selectVoiceChannel(null);
                showToast({ text: "AutoDisconnect left the call." });
            });
        }
    },
    stop: clear
});
