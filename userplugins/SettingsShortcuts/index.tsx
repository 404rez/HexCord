// HexCord adaptation of TestCord · src/testcordplugins/settingsShortcuts/index.tsx
/*
 * Vencord, a Discord client mod
 * Copyright (c) 2025 Vendicated and contributors
 * SPDX-License-Identifier: GPL-3.0-or-later
 */
import definePlugin from "@utils/types";
import { openPluginModal } from "@components/settings";
import Plugins from "~plugins";
function mic(){openPluginModal(Plugins.CustomMicQuality);}
function stream(){openPluginModal(Plugins.CustomStreamQuality);}

export default definePlugin({
    name: "SettingsShortcuts",
    description: "Open the microphone and screen sharing preferences directly from the plugin library.",
    authors: [{ name: "x2b", id: 0n }, { name: "HexCord", id: 0n }],
    tags: ["Utility"],
    start(){
        document.documentElement.dataset.hcShortcuts="true";
        document.addEventListener("hc-mic-prefs",mic);
        document.addEventListener("hc-stream-prefs",stream);
    },
    stop(){
        delete document.documentElement.dataset.hcShortcuts;
        document.removeEventListener("hc-mic-prefs",mic);
        document.removeEventListener("hc-stream-prefs",stream);
    }
});
