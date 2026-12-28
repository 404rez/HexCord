/*
 * Vencord, a Discord client mod
 * Copyright (c) 2026 Vendicated and contributors
 * SPDX-License-Identifier: GPL-3.0-or-later
 */
// HexCord adaptation of Illegalcord VoiceServerInfo.
import definePlugin, { OptionType } from "@utils/types";
import { RTCConnectionStore, useStateFromStores, openModal, closeModal, Modal } from "@webpack/common";
const key = "hc-relay";
function Report() {
    const lines = useStateFromStores([RTCConnectionStore], () => {
        if (!RTCConnectionStore.isConnected()) return ["Join voice to see connection details."];
        const loss = RTCConnectionStore.getOutboundLossRate();
        return [
            "Relay · " + (RTCConnectionStore.getHostname() || "Unavailable"),
            "Quality · " + RTCConnectionStore.getQuality(),
            "Latest ping · " + (RTCConnectionStore.getLastPing() ?? "—") + " ms",
            "Mean ping · " + Math.round(RTCConnectionStore.getAveragePing()) + " ms",
            "Recent pings · " + RTCConnectionStore.getPings().slice(-8).join(", "),
            "Outbound loss rate · " + (loss ?? "—")
        ];
    });
    return <div style={{ lineHeight: 1.8, overflowWrap: "anywhere" }}>{lines.map(line => <div key={line}>{line}</div>)}</div>;
}
function open() { openModal(props => <Modal {...props} title="Voice relay" size="md"><Report/></Modal>, { modalKey: key }); }

export default definePlugin({
    name: "VoiceServerInfo",
    description: "Inspect current relay hostname, ping history, connection quality and packet loss from settings or the toolbox.",
    authors: [{ name: "irritably", id: 0n }, { name: "HexCord", id: 0n }],
    tags: ["Voice"],
    settingsAboutComponent: Report,
    toolboxActions: { "Voice relay": open },
    stop() { closeModal(key); }
});
