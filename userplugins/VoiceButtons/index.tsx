/*
 * Vencord, a Discord client mod
 * Copyright (c) 2025 Vendicated and contributors
 * SPDX-License-Identifier: GPL-3.0-or-later
 */
// HexCord adaptation of Equicord VoiceButtons.
import definePlugin, { OptionType } from "@utils/types";
import { MediaEngineStore, UserStore, useStateFromStores } from "@webpack/common";
import { definePluginSettings } from "@api/Settings";
import { findByPropsLazy } from "@webpack";
import { openPrivateChannel } from "@utils/discord";
import ErrorBoundary from "@components/ErrorBoundary";
import type { User } from "@vencord/discord-types";

const actions = findByPropsLazy("toggleLocalMute", "setLocalVolume");
const settings = definePluginSettings({
    chat: { type: OptionType.BOOLEAN, description: "Show direct message shortcut", default: true },
    mute: { type: OptionType.BOOLEAN, description: "Show local mute toggle", default: true }
});
function Controls({ user }: { user: User; }) {
    const muted = useStateFromStores([MediaEngineStore], () => MediaEngineStore.isLocalMute(user.id));
    const { chat, mute } = settings.use(["chat", "mute"]);
    return <span style={{ display: "inline-flex", gap: 5 }} onClick={e => e.stopPropagation()}>
        {chat && <button aria-label="Message" style={{ color: "var(--text-link)" }} onClick={() => openPrivateChannel(user.id)}>DM</button>}
        {mute && <button aria-pressed={muted} style={{ color: "var(--text-default)" }}
            onClick={() => actions.toggleLocalMute(user.id)}>{muted ? "Unmute" : "Mute"}</button>}
    </span>;
}

export default definePlugin({
    name: "VoiceButtons",
    description: "Open DMs and toggle local mute from participant controls in the voice panel.",
    authors: [{ name: "nicola02nb and omaw", id: 0n }, { name: "HexCord", id: 0n }],
    tags: ["Voice"],
    settings,
    patches: [{
        find: ".VOICE_PANEL}}",
        replacement: {
            match: /\}\),children:\[(?=.{0,50}#{intl::PRIORITY_SPEAKER})/,
            replace: "$&$self.renderButtons(arguments[0]?.user),"
        }
    }],
    renderButtons(user?: User) {
        if (!user || user.id === UserStore.getCurrentUser()?.id) return null;
        return <ErrorBoundary noop><Controls user={user}/></ErrorBoundary>;
    }
});
