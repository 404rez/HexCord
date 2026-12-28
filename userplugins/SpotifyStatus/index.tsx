// HexCord adaptation of Kittycord · src/kittycordplugins/spotifyStatus/index.tsx
/*
 * Kittycord, a Discord client mod
 * Copyright (c) 2025 Vendicated and contributors
 * SPDX-License-Identifier: GPL-3.0-or-later
 */
import definePlugin, { OptionType } from "@utils/types";
import { definePluginSettings } from "@api/Settings";
import { SpotifyStore } from "@plugins/spotifyControls/SpotifyStore";
import { FluxDispatcher, showToast } from "@webpack/common";
const settings = definePluginSettings({
    title: { type: OptionType.STRING, default: "Spotify", description: "Listening activity title" },
    album: { type: OptionType.BOOLEAN, default: false, description: "Include album after artist" }
});
const socketId = "hc-listening";
let running = false;
let displayed = "";
let visible = true;
function sync() {
    const track = SpotifyStore.track;
    const current = visible && track && SpotifyStore.isPlaying && !track.isLocal ? track : null;
    const key = current?.id ?? "";
    if (key === displayed) return;
    displayed = key;
    const activity = current ? {
        application_id: "0", type: 2, flags: 1, name: settings.store.title.slice(0, 100) || "Spotify",
        details: current.name.slice(0, 128),
        state: (current.artists.map(a => a.name).join(", ") + (settings.store.album ? " · " + current.album.name : "")).slice(0,128)
    } : null;
    FluxDispatcher.wait(() => {
        if (running && displayed === key) FluxDispatcher.dispatch({ type: "LOCAL_ACTIVITY_UPDATE", socketId, activity });
    });
}

export default definePlugin({
    name: "SpotifyStatus",
    description: "Show the current non-local Spotify track as a configurable listening activity while playing.",
    authors: [{ name: "Kittycord", id: 0n }, { name: "HexCord", id: 0n }],
    tags: ["Utility"],
    settings,
    dependencies: ["SpotifyControls"],
    toolboxActions: {
        "Toggle HexCord Spotify activity"() {
            visible = !visible;
            sync();
            showToast({ text: visible ? "HexCord Spotify activity visible" : "HexCord Spotify activity hidden" });
        }
    },
    start() { visible = true; running = true; SpotifyStore.addChangeListener(sync); sync(); },
    stop() {
        running = false;
        SpotifyStore.removeChangeListener(sync);
        displayed = "";
        FluxDispatcher.wait(() => {
            if (!running) FluxDispatcher.dispatch({ type: "LOCAL_ACTIVITY_UPDATE", socketId, activity: null });
        });
    }
});
