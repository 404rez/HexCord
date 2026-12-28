/*
 * Nightcord, a Discord client mod
 * Copyright (c) 2026 Vendicated and contributors
 * SPDX-License-Identifier: GPL-3.0-or-later
 */
// HexCord adaptation of nightcord GlobalVoiceMute.
import definePlugin, { OptionType } from "@utils/types";
import { MediaEngineStore, RelationshipStore, UserStore, VoiceStateStore, SelectedChannelStore, Menu, showToast } from "@webpack/common";
import { definePluginSettings } from "@api/Settings";
import { findByPropsLazy } from "@webpack";
import { Button } from "@components/Button";
const settings = definePluginSettings({
    allow: { type: OptionType.CUSTOM, default: {} as Record<string, string[]> },
    friends: { type: OptionType.BOOLEAN, default: true, description: "Allow friends to speak", onChange: sync }
});
const actions = findByPropsLazy("toggleLocalMute", "setLocalVolume");
let room: string | undefined;
const changed = new Set<string>();
function restore(id: string) {
    if (changed.delete(id) && MediaEngineStore.isLocalMute(id)) actions.toggleLocalMute(id);
}
function clear() {
    room = undefined;
    for (const id of changed) restore(id);
}
function sync() {
    const me = UserStore.getCurrentUser()?.id;
    if (!room || !me || room !== SelectedChannelStore.getVoiceChannelId()) return clear();
    const callers = new Set(Object.keys(VoiceStateStore.getVoiceStatesForChannel(room) ?? {}));
    for (const id of changed) if (!callers.has(id)) restore(id);
    for (const id of callers) {
        if (id === me || settings.store.allow[me]?.includes(id) || (settings.store.friends && RelationshipStore.isFriend(id))) {
            restore(id); continue;
        }
        if (!changed.has(id) && !MediaEngineStore.isLocalMute(id)) {
            actions.toggleLocalMute(id);
            changed.add(id);
        }
    }
}
function toggle() {
    if (room) clear();
    else {
        room = SelectedChannelStore.getVoiceChannelId() || undefined;
        if (!room) return showToast({ text: "Join voice first." });
        sync();
    }
    showToast({ text: room ? "Call filter active" : "Call filter off" });
}

export default definePlugin({
    name: "GlobalVoiceMute",
    description: "Locally mute new and current callers except your allowlist. Enable from the toolbox or settings for one call.",
    authors: [{ name: "Nightcord", id: 0n }, { name: "HexCord", id: 0n }],
    tags: ["Voice"],
    settings,
    settingsAboutComponent: () => <Button onClick={toggle}>Toggle call filter</Button>,
    toolboxActions: { "Toggle call filter": toggle },
    contextMenus: { "user-context"(children, { user }) {
        const owner = UserStore.getCurrentUser()?.id;
        if (!owner || !user || user.id === owner) return;
        const ids = settings.store.allow[owner] ?? [];
        children.push(<Menu.MenuCheckboxItem id="hc-allowed" label="Allow through call filter" checked={ids.includes(user.id)} action={() => {
            if (owner !== UserStore.getCurrentUser()?.id) return;
            settings.store.allow = { ...settings.store.allow, [owner]: ids.includes(user.id) ? ids.filter(i => i !== user.id) : [...ids, user.id] };
            sync();
        }}/>);
    } },
    flux: { VOICE_STATE_UPDATES() { if (room) queueMicrotask(sync); }, VOICE_CHANNEL_SELECT() { queueMicrotask(sync); }, LOGOUT: clear },
    stop: clear
});
