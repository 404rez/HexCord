/*
 * Vencord, a Discord client mod
 * Copyright (c) 2025 Vendicated and contributors
 * SPDX-License-Identifier: GPL-3.0-or-later
 */
// HexCord adaptation of TestCord SoloAudio.
import definePlugin, { OptionType } from "@utils/types";
import { MediaEngineStore, RelationshipStore, UserStore, VoiceStateStore, SelectedChannelStore, Menu, showToast } from "@webpack/common";
import { definePluginSettings } from "@api/Settings";
import { findByPropsLazy } from "@webpack";
import { isPluginEnabled } from "@api/PluginManager";
const actions = findByPropsLazy("setLocalVolume", "toggleLocalMute");
const settings = definePluginSettings({
    boost: { type: OptionType.SLIDER, markers: [100, 110, 125, 150], default: 100, description: "Selected speakers as a percentage of previous levels, capped at 200", onChange: sync },
    level: { type: OptionType.SLIDER, markers: [0, 10, 25, 50, 75], default: 10, description: "Background volume as a percentage of previous levels", onChange: sync },
    friends: { type: OptionType.BOOLEAN, default: false, description: "Keep friends audible", onChange: sync }
});
const chosen = new Set<string>();
const levels = new Map<string, { before: number; now: number; }>();
let room: string | undefined;
function restore(id: string) {
    const old = levels.get(id);
    levels.delete(id);
    if (old && old.now === MediaEngineStore.getLocalVolume(id)) actions.setLocalVolume(id, old.before);
}
function clear() { room = undefined; chosen.clear(); for (const id of levels.keys()) restore(id); }
function sync() {
    if (!room || room !== SelectedChannelStore.getVoiceChannelId() || isPluginEnabled("UniversalVolume")) return clear();
    const ids = new Set(Object.keys(VoiceStateStore.getVoiceStatesForChannel(room) ?? {}));
    for (const id of chosen) if (!ids.has(id)) chosen.delete(id);
    if (!chosen.size) return clear();
    for (const id of levels.keys()) if (!ids.has(id)) restore(id);
    for (const id of ids) {
        const focus = chosen.has(id);
        if (id === UserStore.getCurrentUser()?.id || (focus ? settings.store.boost === 100 : settings.store.friends && RelationshipStore.isFriend(id))) {
            restore(id); continue;
        }
        const current = MediaEngineStore.getLocalVolume(id);
        const old = levels.get(id);
        if (!Number.isFinite(current) || (old && old.now !== current)) continue;
        const before = old?.before ?? current;
        const now = focus ? Math.max(before, Math.min(200, Math.round(before * settings.store.boost / 100))) : Math.round(before * settings.store.level / 100);
        if (current !== now) actions.setLocalVolume(id, now);
        levels.set(id, { before, now });
    }
}

export default definePlugin({
    name: "SoloAudio",
    description: "Right-click call participants to keep selected people audible and lower the rest locally.",
    authors: [{ name: "TestCord contributors", id: 0n }, { name: "HexCord", id: 0n }],
    tags: ["Voice"],
    settings,
    contextMenus: { "user-context"(children, { user }) {
        const id = SelectedChannelStore.getVoiceChannelId();
        if (!id || !user || user.id === UserStore.getCurrentUser()?.id || VoiceStateStore.getVoiceStateForUser(user.id)?.channelId !== id) return;
        children.push(<Menu.MenuCheckboxItem id="hc-solo" label="Solo audio" checked={chosen.has(user.id)} action={() => {
            if (isPluginEnabled("UniversalVolume")) return showToast({ text: "Turn off UniversalVolume before soloing." });
            room = id;
            if (chosen.has(user.id)) chosen.delete(user.id); else chosen.add(user.id);
            sync();
        }}/>);
        if (room) children.push(<Menu.MenuItem id="hc-restore" label="End solo audio" action={clear}/>);
    } },
    toolboxActions: { "End solo audio": clear },
    flux: { VOICE_STATE_UPDATES() { if (room) queueMicrotask(sync); }, LOGOUT: clear },
    stop: clear
});
