/*
 * Equicord adaptation for HexCord
 * Copyright (c) 2024 Vendicated and contributors
 * SPDX-License-Identifier: GPL-3.0-or-later
 */
import * as DataStore from "@api/DataStore";
import { Menu, SelectedChannelStore, showToast, UserStore, VoiceStateStore } from "@webpack/common";
import definePlugin from "@utils/types";

type Totals = Record<string, number>;
let owner: string | undefined;
const starts = new Map<string, number>();
let timer: ReturnType<typeof setInterval>;
let running = false;
function failure() {
    showToast({ text: "Unable to update local voice totals.", variant: "critical" });
}
function sample(flush = false) {
    const now = Date.now();
    const me = UserStore.getCurrentUser()?.id;
    const channel = SelectedChannelStore.getVoiceChannelId();
    const peers = new Set<string>();
    if (channel && me && running) {
        for (const state of Object.values(VoiceStateStore.getVoiceStatesForChannel(channel) ?? {})) {
            if (state.userId && state.userId !== me) peers.add(state.userId);
        }
    }
    const deltas: Totals = {};
    for (const [id, start] of starts) {
        if (owner === me && peers.has(id) && !flush) continue;
        deltas[id] = Math.max(0, now - start);
        starts.delete(id);
    }
    if (owner && Object.keys(deltas).length) {
        void DataStore.update<Totals>("hc-voice:" + owner, (old = {}) => {
            for (const [id, elapsed] of Object.entries(deltas)) old[id] = (old[id] ?? 0) + elapsed;
            return old;
        }).catch(failure);
    }
    owner = me;
    for (const id of peers) if (!starts.has(id)) starts.set(id, now);
}
function change() { sample(); }
export function duration(ms: number) {
    const seconds = Math.floor(ms / 1000);
    return Math.floor(seconds / 3600) + "h " + Math.floor(seconds / 60) % 60 + "m " + seconds % 60 + "s";
}
async function inspect(id: string) {
    const me = owner;
    if (!me) return;
    try {
        sample(true);
        const totals = await DataStore.get<Totals>("hc-voice:" + me);
        if (running && me === owner) showToast({ text: "Shared voice time · " + duration(totals?.[id] ?? 0) });
    } catch { failure(); }
}

export default definePlugin({
    name: "VoiceStats",
    description: "Show total time spent in the same voice channel from a user’s context menu.",
    authors: [{ name: "Moowi", id: 0n }],
    tags: ["Utility", "Shortcuts"],
    contextMenus: {
        "user-context"(children, { user }) {
            if (user?.id && user.id !== owner) children.push(<Menu.MenuItem id="hc-voice-stat" label="Show shared voice time" action={() => inspect(user.id)} />);
        }
    },
    start() {
        running = true;
        VoiceStateStore.addChangeListener(change);
        UserStore.addChangeListener(change);
        SelectedChannelStore.addChangeListener(change);
        sample();
        timer = setInterval(() => sample(true), 60000);
    },
    stop() {
        running = false;
        VoiceStateStore.removeChangeListener(change);
        UserStore.removeChangeListener(change);
        SelectedChannelStore.removeChangeListener(change);
        clearInterval(timer);
        sample(true);
        owner = undefined;
    }
});
