/*
 * Vencord, a Discord client mod
 * Copyright (c) 2026 Vendicated and contributors
 * SPDX-License-Identifier: GPL-3.0-or-later
 */
// HexCord adaptation of Illegalcord StereoScreenshareAudio.
import definePlugin, { OptionType } from "@utils/types";
import { isPluginEnabled } from "@api/PluginManager";
function stereo(sdp: string) {
    if (!/^m=video [1-9]/m.test(sdp)) return sdp;
    return sdp.split(/(?=^m=)/m).map(section => {
        if (!/^m=audio [1-9]/.test(section) || /^a=(recvonly|inactive)$/m.test(section)) return section;
        const opus = new Set([...section.matchAll(/^a=rtpmap:(\d+) opus\/48000\/2\s*$/gim)].map(m => m[1]));
        return section.replace(/^a=fmtp:(\d+)[ \t]+(.+)$/gim, (row, id, params: string) => {
            if (!opus.has(id)) return row;
            const fields = params.split(";").filter(v => v && !/^\s*(?:sprop-)?stereo\s*=/i.test(v));
            return "a=fmtp:" + id + " " + [...fields, "stereo=1", "sprop-stereo=1"].join(";");
        });
    }).join("");
}
let restore: (() => void) | undefined;

export default definePlugin({
    name: "StereoScreenshareAudio",
    description: "Request stereo Opus playback on new browser video sessions that offer two-channel audio. Defers to AntiStereo.",
    authors: [{ name: "Nerdwave", id: 0n }, { name: "HexCord", id: 0n }],
    tags: ["Voice"],
    start() {
        if (restore) return;
        const target = RTCPeerConnection.prototype;
        const original = target.setRemoteDescription;
        let active = true;
        const hook = function (this: RTCPeerConnection, desc: RTCSessionDescriptionInit, ...args: unknown[]) {
            if (active && desc?.sdp && !isPluginEnabled("AntiStereo")) {
                const sdp = stereo(desc.sdp);
                if (desc.sdp !== sdp) desc = { type: desc.type, sdp };
            }
            return Reflect.apply(original, this, [desc, ...args]);
        } as typeof original;
        target.setRemoteDescription = hook;
        restore = () => { active = false; if (target.setRemoteDescription === hook) target.setRemoteDescription = original; };
    },
    stop() { restore?.(); restore = undefined; }
});
