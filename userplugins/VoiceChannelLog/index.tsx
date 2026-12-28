/*
 * Vencord, a Discord client mod
 * Copyright (c) 2024 Vendicated and contributors
 * SPDX-License-Identifier: GPL-3.0-or-later
 */
// HexCord adaptation of Equicord VoiceChannelLog.
import definePlugin, { OptionType } from "@utils/types";
import { Menu, RelationshipStore, SelectedChannelStore, UserStore, VoiceStateStore, Modal, openModal, closeModal, React } from "@webpack/common";
import { definePluginSettings } from "@api/Settings";
import { Button } from "@components/Button";
import type { RenderModalProps } from "@vencord/discord-types";

const key = "hc-voice-log";
const settings = definePluginSettings({
    audio: { type: OptionType.BOOLEAN, description: "Include mute and deafen changes", default: true },
    video: { type: OptionType.BOOLEAN, description: "Include camera and screen changes", default: true }
});
let active = false;
let room: string | undefined;
let cache = new Map<string, string>();
let lines: string[] = [];
const listeners = new Set<() => void>();
function subscribe(fn: () => void) { listeners.add(fn); return () => { listeners.delete(fn); }; }
function publish(next: string[]) { lines = next.slice(0, 150); listeners.forEach(fn => fn()); }
function reset() { room = undefined; cache.clear(); publish([]); }
function sync() {
    if (!active) return;
    const id = SelectedChannelStore.getVoiceChannelId();
    if (!id) return reset();
    const next = new Map<string, string>();
    const events: string[] = [];
    function record(uid: string, change: string) {
        if (room !== id || RelationshipStore.isBlockedOrIgnored(uid)) return;
        events.push([new Date().toLocaleTimeString(), UserStore.getUser(uid)?.username ?? "Participant", change].join(" · "));
    }
    for (const s of Object.values(VoiceStateStore.getVoiceStatesForChannel(id) ?? {})) {
        const flags = [s.selfMute || s.mute, s.selfDeaf || s.deaf, s.selfVideo, s.selfStream].map(x => x ? "1" : "0").join("");
        const before = cache.get(s.userId);
        next.set(s.userId, flags);
        if (!before) record(s.userId, "joined");
        else ["mute", "deafen", "camera", "screen share"].forEach((label, i) => {
            if ((i < 2 ? settings.store.audio : settings.store.video) && flags[i] !== before[i])
                record(s.userId, label + (flags[i] === "1" ? " on" : " off"));
        });
    }
    for (const uid of cache.keys()) if (!next.has(uid)) record(uid, "left");
    if (room !== id) publish([]);
    else if (events.length) publish([...events, ...lines]);
    room = id;
    cache = next;
}
function Log(props: RenderModalProps) {
    const rows = React.useSyncExternalStore(subscribe, () => lines);
    return <Modal {...props} title="Current voice session" size="md">
        <Button onClick={() => publish([])}>Clear</Button>
        <div style={{ maxHeight: "55vh", overflow: "auto", lineHeight: 1.8 }}>
            {rows.length ? rows.map((line, i) => <div key={i}>{line}</div>) : "No call events yet."}
        </div>
    </Modal>;
}
function open() { openModal(props => <Log {...props}/>, { modalKey: key }); }

export default definePlugin({
    name: "VoiceChannelLog",
    description: "Review joins, departures, camera, mute, deafen and screen share changes during your current call.",
    authors: [{ name: "Sqaaakoi, thororen, nyx, Moxxie, Fres and amy", id: 0n }, { name: "HexCord", id: 0n }],
    tags: ["Voice"],
    settings,
    settingsAboutComponent: () => <Button onClick={open}>Current voice session</Button>,
    toolboxActions: { "Current voice session": open },
    contextMenus: { "channel-context"(children, { channel }) {
        if (channel?.id && channel.id === room)
            children.push(<Menu.MenuItem id="hc-log-voice" label="Current voice session" action={open}/>);
    } },
    start() { active = true; sync(); },
    flux: {
        LOGOUT: reset,
        VOICE_CHANNEL_SELECT() { queueMicrotask(sync); },
        VOICE_STATE_UPDATES() { queueMicrotask(sync); }
    },
    stop() { active = false; reset(); closeModal(key); }
});
