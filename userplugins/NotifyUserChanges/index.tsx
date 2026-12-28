// HexCord port of evencord / src/esharqplugins/notifyUserChanges/index.tsx
/*
 * Vencord, a Discord client mod
 * Copyright (c) 2024 Vendicated and contributors
 * SPDX-License-Identifier: GPL-3.0-or-later
 */
import definePlugin, { OptionType } from "@utils/types";
import { definePluginSettings } from "@api/Settings";
import { ChannelStore, Menu, PermissionStore, PermissionsBits, PresenceStore, RelationshipStore, StreamerModeStore, UserStore, VoiceStateStore, showToast } from "@webpack/common";

const settings = definePluginSettings({
    status: { type: OptionType.BOOLEAN, default: true, description: "Alert on presence changes" },
    // Kittycord StatusWatch and OpenCord WatchUsers (KillaMeep, x2b).
    idle: { type: OptionType.BOOLEAN, default: true, description: "Include idle and Do Not Disturb transitions" },
    joins: { type: OptionType.BOOLEAN, default: true, description: "Include voice joins" },
    leaves: { type: OptionType.BOOLEAN, default: true, description: "Include voice departures" },
    moves: { type: OptionType.BOOLEAN, default: true, description: "Include moves between visible channels" },
    voice: { type: OptionType.BOOLEAN, default: true, description: "Alert on voice changes" }
});
const watched = new Map<string, { status: string; voice: string; }>();
function room(id: string) {
    const channel = ChannelStore.getChannel(VoiceStateStore.getVoiceStateForUser(id)?.channelId ?? "");
    return channel?.guild_id && PermissionStore.can(PermissionsBits.VIEW_CHANNEL, channel) ? channel.id : "";
}
export function update(id: string, status?: string) {
    const entry = watched.get(id);
    if (!entry) return;
    if (!RelationshipStore.isFriend(id)) { watched.delete(id); return; }
    const name = UserStore.getUser(id)?.username;
    if (!name) return;
    if (status) {
        const change = settings.store.idle || status === "offline" || entry.status === "offline";
        if (change && !StreamerModeStore.enabled && status !== entry.status && settings.store.status) showToast({ text: name + " is now " + status });
        entry.status = status;
    } else {
        const next = room(id);
        const moving = !!(entry.voice && next);
        const wanted = moving ? settings.store.moves : next ? settings.store.joins : settings.store.leaves;
        if (wanted && !StreamerModeStore.enabled && next !== entry.voice && settings.store.voice)
            showToast({ text: name + (next ? (moving ? " moved to " : " joined ") + ChannelStore.getChannel(next)?.name : " left voice") });
        entry.voice = next;
    }
}

export default definePlugin({
    name: "NotifyUserChanges",
    description: "Choose friends to receive local alerts for status changes and moves between visible voice rooms this session.",
    authors: [{ name: "D3SOX", id: 0n }, { name: "HexCord", id: 0n }],
    tags: ["Friends", "Voice"],
    settings,
    contextMenus: { "user-context"(items, { user }) {
        if (!user || !RelationshipStore.isFriend(user.id)) return;
        const id = user.id;
        items.push(<Menu.MenuCheckboxItem id="hc-notify-friend" label="Notify changes this session" checked={watched.has(id)}
            action={() => {
                if (watched.has(id)) watched.delete(id);
                else watched.set(id, { voice: room(id), status: PresenceStore.getStatus(id) });
            }}/>);
    } },
    flux: {
        LOGOUT() { watched.clear(); },
        RELATIONSHIP_REMOVE({ relationship }) { watched.delete(relationship?.id); },
        PRESENCE_UPDATES({ updates }) { if (watched.size) for (const u of updates ?? []) if (u.status) update(u.user?.id, u.status); },
        VOICE_STATE_UPDATES({ voiceStates }) {
            if (watched.size) for (const { userId } of voiceStates ?? []) if (watched.has(userId)) queueMicrotask(() => update(userId));
        }
    },
    stop() { watched.clear(); }
});
