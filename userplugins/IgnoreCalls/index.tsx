/*
 * Vencord, a Discord client mod
 * Copyright (c) 2025 Vendicated and contributors
 * SPDX-License-Identifier: GPL-3.0-or-later
 */
// HexCord adaptation of Equicord · src/equicordplugins/ignoreCalls/index.tsx
import definePlugin, { OptionType } from "@utils/types";
import { definePluginSettings } from "@api/Settings";
import { NavContextMenuPatchCallback } from "@api/ContextMenu";
import { ChannelStore, Menu, UserStore } from "@webpack/common";
import { localFilter } from "../../prismdock/filter09";

const settings = definePluginSettings({
    ignored: { type: OptionType.CUSTOM, default: {} as Record<string, string[]> }
});
const temporary = new Set<string>();
const menu: NavContextMenuPatchCallback = (children, { user, channel }) => {
    const owner = UserStore.getCurrentUser()?.id;
    const id = channel && [1,3].includes(channel.type) ? channel.id : user && ChannelStore.getDMFromUserId(user.id);
    if (!owner || !id) return;
    const key = owner + ":" + id;
    const permanent = (settings.store.ignored[owner] ?? []).includes(id);
    const session = temporary.has(key);
    children.push(<Menu.MenuItem id="hc-calls" label="Incoming calls">
        <Menu.MenuCheckboxItem id="hc-calls-session" label="Silence for this session" checked={session}
            action={() => { if (session) temporary.delete(key); else temporary.add(key); }}/>
        <Menu.MenuCheckboxItem id="hc-calls-always" label="Always silence" checked={permanent} action={() => {
            if (UserStore.getCurrentUser()?.id !== owner) return;
            const ids = settings.store.ignored[owner] ?? [];
            settings.store.ignored = { ...settings.store.ignored, [owner]: permanent ? ids.filter(i => i !== id) : [...ids,id] };
        }}/>
    </Menu.MenuItem>);
};
const rings = localFilter(event => {
    if (event.type !== "CALL_CREATE" && event.type !== "CALL_UPDATE") return;
    const owner = UserStore.getCurrentUser()?.id;
    const call = event.call;
    const id = call?.channelId ?? call?.channel_id;
    if (!owner || !id || !Array.isArray(call.ringing) || !call.ringing.includes(owner)) return;
    if (!temporary.has(owner + ":" + id) && !settings.store.ignored[owner]?.includes(id)) return;
    if (!Object.isFrozen(event)) event.call = { ...call, ringing: call.ringing.filter((i: string) => i !== owner) };
});

export default definePlugin({
    name: "IgnoreCalls",
    description: "Silence incoming DM and group call rings locally for the session or until restored.",
    authors: [{ name: "TheArmagan and thororen", id: 0n }, { name: "HexCord", id: 0n }],
    tags: ["Voice", "Privacy"],
    settings,
    contextMenus: { "user-context": menu, "gdm-context": menu },
    start: rings.start,
    stop() { rings.stop(); temporary.clear(); },
    flux: { LOGOUT() { temporary.clear(); } }
});
