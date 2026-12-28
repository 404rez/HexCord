/*
 * Vencord, a Discord client mod
 * Copyright (c) 2025 Vendicated and contributors
 * SPDX-License-Identifier: GPL-3.0-or-later
 */
// HexCord adaptation of Equicord InstantScreenshare.
import definePlugin, { OptionType } from "@utils/types";
import { SelectedChannelStore, ChannelStore, PermissionStore, PermissionsBits, MediaEngineStore, ApplicationStreamingStore, showToast, Modal, openModal, closeModal, useEffect, useState } from "@webpack/common";
import { definePluginSettings } from "@api/Settings";
import { Button } from "@components/Button";
import { findByCodeLazy } from "@webpack";
import type { RenderModalProps } from "@vencord/discord-types";
import { getUserSettingLazy } from "@api/UserSettings";
const sources = findByCodeLazy("desktop sources");
const startStream = findByCodeLazy('type:"STREAM_START"');
const preview = getUserSettingLazy("voiceAndVideo", "disableStreamPreviews");
const settings = definePluginSettings({
    prompt: { type: OptionType.BOOLEAN, default: false, description: "Open the window picker on joining a call" },
    key: { type: OptionType.STRING, default: "W", description: "Shortcut letter after Ctrl+Alt", isValid: (k: string) => /^[a-z]$/i.test(k) }
});
const key = "hc-quick-window";
type Source = { id: string; name: string; };
let generation = 0, timer: ReturnType<typeof setTimeout> | undefined;
function canShare(id: string) {
    const channel = ChannelStore.getChannel(id);
    return id === SelectedChannelStore.getVoiceChannelId() && channel && channel.type !== 13 &&
        !ApplicationStreamingStore.getCurrentUserActiveStream() &&
        (!channel.guild_id || PermissionStore.can(PermissionsBits.STREAM, channel));
}
async function windows(): Promise<Source[]> {
    const list: Source[] = await sources(MediaEngineStore.getMediaEngine(), navigator.platform.startsWith("Win"), ["window"], null);
    return list.filter(item => item.name && item.id?.startsWith("window:"));
}
function Picker({ props, room }: { props: RenderModalProps; room: string; }) {
    const [rows, load] = useState<Source[]>([]), [status, report] = useState("Looking for windows…");
    const [selected, select] = useState<Source>(), [busy, setBusy] = useState(false);
    useEffect(() => {
        let alive = true;
        windows().then(list => {
            if (alive) { load(list); report("No shareable windows"); }
        }).catch(() => { if (alive) report("Desktop source picker unavailable"); });
        return () => { alive = false; generation++; };
    }, []);
    async function share() {
        if (!selected || busy) return;
        setBusy(true);
        const token = generation;
        try {
            const exists = (await windows()).some(w => w.id === selected.id && w.name === selected.name);
            if (token !== generation) return;
            if (!exists || !canShare(room)) throw Error();
            await startStream(ChannelStore.getChannel(room).guild_id ?? null, room, {
                pid: null, sourceId: selected.id, sourceName: selected.name, sound: false, previewDisabled: preview?.getSetting() ?? true
            });
            closeModal(key);
        } catch { if (token === generation) { setBusy(false); showToast({ text: "Cannot start share. Check the window and call." }); } }
    }
    return <Modal {...props} title="Share a window without audio" size="md">
        <div style={{ maxHeight: "46vh", overflow: "auto" }}>
            {!rows.length && status}
            {rows.map(w => <label key={w.id} style={{ display: "block", padding: 8, overflowWrap: "anywhere" }}>
                <input type="radio" name={key} checked={selected?.id === w.id} disabled={busy} onChange={() => select(w)}/> {w.name}
            </label>)}
        </div>
        <Button disabled={!selected || busy} onClick={share}>Start sharing</Button>
    </Modal>;
}
function open() {
    const room = SelectedChannelStore.getVoiceChannelId();
    if (!room || !canShare(room)) return showToast({ text: "Join a call with permission to share first" });
    openModal(props => <Picker props={props} room={room}/>, { modalKey: key });
}
function shortcut(e: KeyboardEvent) {
    if (e.defaultPrevented || e.isComposing || e.target instanceof Element && e.target.closest("input,textarea,[contenteditable]")) return;
    if (!e.repeat && e.ctrlKey && e.altKey && !e.shiftKey && e.key.toLowerCase() === settings.store.key.toLowerCase()) {
        e.preventDefault();
        open();
    }
}
function reset() { generation++; clearTimeout(timer); closeModal(key); }

export default definePlugin({
    name: "InstantScreenshare",
    description: "Press Ctrl+Alt+W or use the toolbox to pick and share a desktop window during a call. Optionally prompt on joining.",
    authors: [{ name: "HAHALOSAH, thororen and mart", id: 0n }, { name: "HexCord", id: 0n }],
    tags: ["Voice"],
    settings,
    toolboxActions: { "Share a window": open },
    flux: { VOICE_CHANNEL_SELECT({ channelId }) {
        reset();
        if (settings.store.prompt && channelId) timer = setTimeout(() => {
            if (document.hasFocus() && canShare(channelId)) open();
        }, 1200);
    } },
    start() { document.addEventListener("keydown", shortcut); },
    stop() { document.removeEventListener("keydown", shortcut); reset(); }
});
