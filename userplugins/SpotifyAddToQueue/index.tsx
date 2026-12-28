// HexCord adaptation of OpenCord · src/testcordplugins/spotifyAddToQueue.desktop/index.ts
/*
 * Vencord, a Discord client mod
 * Copyright (c) 2025 nin0dev
 * SPDX-License-Identifier: GPL-3.0-or-later
 */
import definePlugin from "@utils/types";
import { SpotifyStore } from "@plugins/spotifyControls/SpotifyStore";
import { Menu, showToast } from "@webpack/common";
export function track(text: string) {
    return text.match(/(?:^|[\s<(])https:\/\/open\.spotify\.com\/(?:intl-[a-z]+\/)?track\/([a-zA-Z0-9]{22})(?=[?\s>#)]|$)/)?.[1];
}

export default definePlugin({
    name: "SpotifyAddToQueue",
    description: "Queue a Spotify track from a linked message on your active Spotify device.",
    authors: [{ name: "nin0dev", id: 0n }, { name: "HexCord", id: 0n }],
    tags: ["Media"],
    dependencies: ["SpotifyControls"],
    contextMenus: { message(children, { message }) {
        const id = track(message.content || "");
        if (!id) return;
        children.push(<Menu.MenuItem id="hc-spotify-queue" label="Add to Spotify queue" action={async () => {
            try {
                await SpotifyStore._req("post", "/queue", { query: { uri: "spotify:track:" + id } });
                showToast({ text: "Added to queue" });
            } catch { showToast({ text: "Check Spotify playback and device availability.", variant: "critical" }); }
        }}/>);
    } }
});
