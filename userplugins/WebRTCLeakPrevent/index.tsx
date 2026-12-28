// HexCord adaptation of OpenCord · src/testcordplugins/webRtcLeakPrevent/index.tsx
/*
 * Vencord, a Discord client mod
 * Copyright (c) 2026 Vendicated and contributors
 * SPDX-License-Identifier: GPL-3.0-or-later
 */
import definePlugin from "@utils/types";
let previous: typeof RTCPeerConnection | undefined;
let wrapper: typeof RTCPeerConnection | undefined;
let enabled = false;

export default definePlugin({
    name: "WebRTCLeakPrevent",
    description: "Require relay candidates for new browser WebRTC connections. Calls without TURN may fail.",
    authors: [{ name: "Irritably", id: 0n }, { name: "HexCord", id: 0n }],
    tags: ["Privacy"],
    start() {
        if (typeof window.RTCPeerConnection !== "function" || enabled) return;
        previous = window.RTCPeerConnection;
        enabled = true;
        wrapper = class extends window.RTCPeerConnection {
            constructor(config?: RTCConfiguration) {
                super(enabled ? { ...config, iceTransportPolicy:"relay" } : config);
            }
            setConfiguration(config: RTCConfiguration = {}) {
                super.setConfiguration(enabled ? { ...config, iceTransportPolicy:"relay" } : config);
            }
        };
        window.RTCPeerConnection = wrapper;
    },
    stop() {
        enabled = false;
        if (previous && window.RTCPeerConnection === wrapper) window.RTCPeerConnection = previous;
        previous = wrapper = undefined;
    }
});
