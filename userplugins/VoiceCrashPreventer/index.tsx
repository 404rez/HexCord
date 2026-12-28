/*
 * Vencord, a Discord client mod
 * Copyright (c) 2025 feelslove and contributors
 * SPDX-License-Identifier: GPL-3.0-or-later
 */
// HexCord adaptation of Kernixcord VoiceCrashPreventer.
import definePlugin, { OptionType } from "@utils/types";
import { showToast } from "@webpack/common";
import { definePluginSettings } from "@api/Settings";
const settings = definePluginSettings({
    notify: { type: OptionType.BOOLEAN, default: true, description: "Notify me if playback was paused" }
});
let restore: (() => void) | undefined, last = 0;

export default definePlugin({
    name: "VoiceCrashPreventer",
    description: "Handle missing or disconnected audio output devices during browser calls. Pause affected playback instead of switching speakers.",
    authors: [{ name: "feelslove", id: 0n }, { name: "HexCord", id: 0n }],
    tags: ["Voice"],
    settings,
    start() {
        if (restore) return;
        const proto = HTMLMediaElement.prototype;
        const original = proto.setSinkId;
        if (typeof original !== "function") throw Error("Client does not support output selection");
        let active = true;
        async function setSinkId(this: HTMLMediaElement, id: string) {
            try { await original.call(this, id); }
            catch (e) {
                if (!active || !(e instanceof DOMException) || !(this.srcObject instanceof MediaStream) ||
                    !["NotFoundError", "AbortError", "NotReadableError"].includes(e.name)) throw e;
                this.pause();
                if (settings.store.notify && Date.now() - last > 5000) {
                    last = Date.now();
                    showToast({ text: "Call output unavailable. Playback paused. Choose another device and reconnect." });
                }
            }
        }
        proto.setSinkId = setSinkId;
        restore = () => { active = false; if (proto.setSinkId === setSinkId) proto.setSinkId = original; };
    },
    stop() { restore?.(); restore = undefined; last = 0; }
});
