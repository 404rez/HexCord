/*
 * Endcord, a Discord client mod
 * Copyright (c) 2026 Vendicated and contributors
 * SPDX-License-Identifier: GPL-3.0-or-later
 */
// HexCord adaptation of Endcord VoiceVUMeters.
import definePlugin, { OptionType } from "@utils/types";
import { ChannelRTCStore, SelectedChannelStore, Modal, openModal, closeModal, useState, useEffect } from "@webpack/common";
import { definePluginSettings } from "@api/Settings";
import { Button } from "@components/Button";
import type { RenderModalProps } from "@vencord/discord-types";

const key = "hc-voice-levels";
const settings = definePluginSettings({
    floor: { type: OptionType.SLIDER, default: -60, markers: [-90, -75, -60, -45, -30], description: "Lowest displayed level (dB)" }
});
function read() {
    const id = SelectedChannelStore.getVoiceChannelId();
    if (!id) return [];
    return ChannelRTCStore.getParticipants(id).flatMap(p =>
        "voiceDb" in p && Number.isFinite(p.voiceDb) ? [{ id: p.user.id, name: p.user.username, db: p.voiceDb }] : []);
}
function Meters(props: RenderModalProps) {
    const [rows, update] = useState(read);
    useEffect(() => {
        const timer = setInterval(() => { if (!document.hidden) update(read()); }, 150);
        return () => clearInterval(timer);
    }, []);
    return <Modal {...props} title="Voice levels" size="md">
        <div style={{ maxHeight: "55vh", overflow: "auto" }}>
            {!rows.length && "No call levels available."}
            {rows.map(r => <label key={r.id} style={{ display: "grid", gap: 4, padding: 6 }}>
                {r.name} · {r.db.toFixed(1)} dB
                <meter style={{ width: "100%" }} min={settings.store.floor} max={0} value={r.db}/>
            </label>)}
        </div>
    </Modal>;
}
function open() { openModal(props => <Meters {...props}/>, { modalKey: key }); }

export default definePlugin({
    name: "VoiceVUMeters",
    description: "Open live participant voice levels from the toolbox or settings in an active call. Uses Discord’s available dB readings.",
    authors: [{ name: "Kurtzon Audio, rootpoi, kraethis and ewlle", id: 0n }, { name: "HexCord", id: 0n }],
    tags: ["Voice"],
    settings,
    settingsAboutComponent: () => <Button onClick={open}>Voice levels</Button>,
    toolboxActions: { "Voice levels": open },
    stop() { closeModal(key); }
});
