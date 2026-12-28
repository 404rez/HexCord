/*
 * Vencord, a Discord client mod
 * Copyright (c) 2024 Vendicated and contributors
 * SPDX-License-Identifier: GPL-3.0-or-later
 */
// HexCord adaptation of TestCord ClickToUnmute by DavidHiFi and Kurtzon.
import { definePluginSettings } from "@api/Settings";
import definePlugin, { OptionType } from "@utils/types";
import { findByPropsLazy } from "@webpack";
import { MediaEngineStore, SelectedChannelStore, useStateFromStores, VoiceStateStore } from "@webpack/common";

const settings = definePluginSettings({
    current: { type: OptionType.BOOLEAN, default: true, description: "Only show the button for people in my active call" },
});

const voice = findByPropsLazy("setLocalVolume", "toggleLocalMute") as { toggleLocalMute(id: string): void; };

export default definePlugin({
    name: "ClickToUnmute",
    description: "Quickly unmute locally muted callers from their member list or DM row.",
    authors: [{ name: "DavidHiFi and Kurtzon", id: 0n }, { name: "HexCord", id: 0n }],
    tags: ["Voice","Accessibility"],
    settings,
    dependencies: ["MemberListDecoratorsAPI"],
    renderMemberListDecorator({ user }) {
        const { current } = settings.use(["current"]);
        const muted = useStateFromStores([MediaEngineStore, VoiceStateStore, SelectedChannelStore], () => {
            if (!user || !MediaEngineStore.isLocalMute(user.id)) return false;
            const channel = SelectedChannelStore.getVoiceChannelId();
            return !current || !!channel && VoiceStateStore.getVoiceStateForUser(user.id)?.channelId === channel;
        });
        if (!muted) return null;
        return <button type="button" aria-label="Unmute locally" title="Unmute locally"
            style={{ color: "var(--text-link)", cursor: "pointer", fontSize: 12 }}
            onClick={event => {
                event.preventDefault();
                event.stopPropagation();
                if (MediaEngineStore.isLocalMute(user.id)) voice.toggleLocalMute(user.id);
            }}>Unmute</button>;
    }
});
