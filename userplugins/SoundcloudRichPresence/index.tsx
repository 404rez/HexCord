/*
 * Vencord, a Discord client mod
 * Copyright (c) 2026 Vendicated and contributors
 * SPDX-License-Identifier: GPL-3.0-or-later
 */
// HexCord adaptation of TestCord SoundCloudRichPresence by Sharp.
import { isPluginEnabled } from "@api/PluginManager";
import { definePluginSettings } from "@api/Settings";
import { Button } from "@components/Button";
import definePlugin, { OptionType, PluginNative } from "@utils/types";
import { FluxDispatcher, UserStore, showToast } from "@webpack/common";
import { publicLink } from "../SoundCordPlayer/link";

const settings = definePluginSettings({
    listen: { type: OptionType.BOOLEAN, default: true, description: "Display as listening instead of playing" },
    link: { type: OptionType.BOOLEAN, default: false, description: "Include a public link to the track or playlist" },
    interval: { type: OptionType.SLIDER, default: 3, markers: [2, 3, 5, 10], stickToMarkers: true, description: "Seconds between playback checks" }
});

let timer: ReturnType<typeof setTimeout> | undefined;
let generation = 0;
let previous = "";
function publish(url: string | null) {
    const path = url && publicLink(url);
    const parts = path ? new URL(path).pathname.slice(1).split("/") : [];
    const pretty = (text: string) => text.replace(/[-_]+/g, " ").trim().slice(0, 128) || "SoundCloud";
    const activity = path ? {
        application_id: "1108588077900898414", name: "SoundCloud", type: settings.store.listen ? 2 : 0, flags: 1,
        details: pretty(parts[parts.length - 1]),
        state: (parts.length === 3 ? "Playlist by " + pretty(parts[0]) : pretty(parts[0])).slice(0, 128),
        ...(settings.store.link ? { buttons: ["Listen on SoundCloud"], metadata: { button_urls: [path] } } : {})
    } : null;
    const value = activity ? JSON.stringify(activity) : "";
    if (previous === value) return;
    FluxDispatcher.dispatch({ type: "LOCAL_ACTIVITY_UPDATE", socketId: "hc-soundcord-presence", activity });
    previous = value;
}
function stop() {
    const token = ++generation;
    clearTimeout(timer);
    FluxDispatcher.wait(() => { if (token === generation) publish(null); });
}
function begin() {
    const client = VencordNative.pluginHelpers?.SoundCordPlayer as PluginNative<typeof import("../SoundCordPlayer/native")> | undefined;
    const owner = UserStore.getCurrentUser()?.id;
    if (!client || !owner || !isPluginEnabled("SoundcloudRichPresence") || !isPluginEnabled("SoundCordPlayer"))
        return showToast({ text: "Enable SoundCordPlayer and SoundcloudRichPresence on desktop." });
    if (isPluginEnabled("SoundcloudRPC")) return showToast({ text: "Disable SoundcloudRPC to use SoundCord activity." });
    if (!confirm("Publicly share the SoundCord track or playlist and artist on Discord while audible? Sharing continues for this session until stopped or signed out.")) return;
    stop();
    const token = generation;
    const valid = () => owner === UserStore.getCurrentUser()?.id && isPluginEnabled("SoundCordPlayer") &&
        isPluginEnabled("SoundcloudRichPresence") && !isPluginEnabled("SoundcloudRPC");
    async function tick() {
        if (token !== generation) return;
        if (!valid()) return stop();
        try {
            const link = await client!.audible();
            if (token !== generation) return;
            if (!valid()) return stop();
            publish(link);
            timer = setTimeout(tick, Math.max(2, settings.store.interval) * 1000);
        } catch {
            if (token !== generation) return;
            stop();
            showToast({ text: "SoundCord playback unavailable. Activity sharing stopped." });
        }
    }
    void tick();
}

export default definePlugin({
    name: "SoundcloudRichPresence",
    description: "Share the audible SoundCord track or playlist publicly as Discord activity after confirming for this session.",
    authors: [{ name: "Sharp", id: 0n }, { name: "HexCord", id: 0n }],
    tags: ["Activity", "Media"],
    settings,
    settingsAboutComponent: () => <>
        <p>Requires SoundCordPlayer on desktop. Public labels come from the opened link. Playlist links identify the set.</p>
        <Button onClick={begin}>Start public sharing</Button>
        <Button onClick={stop}>Stop sharing</Button>
    </>,
    toolboxActions: { "Share SoundCord activity publicly": begin, "Stop SoundCord activity": stop },
    stop,
    flux: { LOGOUT: stop }
});
