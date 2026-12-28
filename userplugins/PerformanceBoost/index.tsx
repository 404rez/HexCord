// HexCord adaptation of OpenCord · src/esharqplugins/PerformanceBoost/index.tsx
/*
 * Vencord, a Discord client mod
 * Copyright (c) 2026 Vendicated and contributors
 * SPDX-License-Identifier: GPL-3.0-or-later
 */
import definePlugin, { OptionType } from "@utils/types";
import { definePluginSettings } from "@api/Settings";
import { Button } from "@components/Button";
import { findStoreLazy } from "@webpack";
import style from "./style.css?managed";
const Games = findStoreLazy("RunningGameStore");
let manual = false;
let playing = false;
const settings = definePluginSettings({
    automatic: { type: OptionType.BOOLEAN, default: true, description: "Use performance mode during detected games", onChange: () => queueMicrotask(sync) },
    compact: { type: OptionType.BOOLEAN, default: true, description: "Reduce space between messages", onChange: () => queueMicrotask(sync) },
    media: { type: OptionType.BOOLEAN, default: false, description: "Hide large media previews until hovered", onChange: () => queueMicrotask(sync) }
});
let running = false;
function sync() {
    const enabled = running && (manual || (playing && settings.store.automatic));
    document.body.classList.toggle("hc-game-active", enabled);
    document.body.classList.toggle("hc-game-compact", enabled && settings.store.compact);
    document.body.classList.toggle("hc-game-media", enabled && settings.store.media);
}
function toggle() { manual = !manual; sync(); }

export default definePlugin({
    name: "PerformanceBoost",
    description: "Switch to compact low-motion chat during games or manually from the toolbox.",
    authors: [{ name: "LOSTSTR", id: 0n }, { name: "HexCord", id: 0n }],
    tags: ["Utility"],
    managedStyle: style,
    settings,
    settingsAboutComponent: () => <Button onClick={toggle}>Toggle manual performance mode</Button>,
    toolboxActions: { "Toggle game mode": toggle },
    start() {
        running = true;
        playing = !!Games?.getRunningGames?.()?.length;
        sync();
    },
    flux: { RUNNING_GAMES_CHANGE({ games }) { playing = !!games?.length; sync(); } },
    stop() { manual = playing = running = false; sync(); }
});
