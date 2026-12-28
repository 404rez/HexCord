/*
 * Vencord, a Discord client mod
 * Copyright (c) 2025 Vendicated and contributors
 * SPDX-License-Identifier: GPL-3.0-or-later
 */
// HexCord adaptation of Equicord SaveFavoriteGIFs by thororen.
import { definePluginSettings } from "@api/Settings";
import definePlugin, { OptionType } from "@utils/types";
import { saveFile } from "@utils/web";
import { showToast, UserSettingsProtoStore } from "@webpack/common";

const settings = definePluginSettings({
    json: { type: OptionType.BOOLEAN, default: false, description: "Save a JSON array instead of one link per line" },
    sort: { type: OptionType.BOOLEAN, default: false, description: "Sort links alphabetically" },
    action: {
        type: OptionType.COMPONENT,
        component: () => <button type="button" style={{ color: "var(--text-link)" }} onClick={download}>Save favorite GIF links</button>
    },
});

let enabled = false;

function download() {
    if (!enabled) return showToast({ text: "Enable SaveFavoriteGIFs first.", variant: "critical" });
    const data = UserSettingsProtoStore.frecencyWithoutFetchingLatest?.favoriteGifs?.gifs ?? {};
    const links = Object.keys(data).filter(link => /^https:\/\/[^\s]+$/i.test(link) && URL.canParse(link));
    if (!links.length) return showToast({ text: "No favorite GIFs are cached.", variant: "critical" });
    const { json, sort } = settings.store;
    if (sort) links.sort();
    const text = json ? JSON.stringify(links, null, 2) : links.join("\n");
    const name = "favorite-gifs-" + new Date().toISOString().slice(0, 10) + (json ? ".json" : ".txt");
    saveFile(new File([text], name, { type: json ? "application/json" : "text/plain" }));
}

export default definePlugin({
    name: "SaveFavoriteGIFs",
    description: "Export your cached favorite GIF links as a local text or JSON file from plugin settings.",
    authors: [{ name: "thororen", id: 0n }, { name: "HexCord", id: 0n }],
    tags: ["Media","Utility"],
    settings,
    start() { enabled = true; },
    stop() { enabled = false; }
});
