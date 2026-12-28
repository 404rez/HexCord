/*
 * Vencord, a Discord client mod
 * Copyright (c) 2026 Vendicated and contributors
 * SPDX-License-Identifier: GPL-3.0-or-later
 */
// HexCord adaptation of OpenCord src/testcordplugins/fixScreenshare/index.tsx
import definePlugin, { OptionType } from "@utils/types";
import { definePluginSettings } from "@api/Settings";
import { Button } from "@components/Button";
import { MediaEngineStore, SelectedChannelStore, showToast } from "@webpack/common";
let timer: ReturnType<typeof setTimeout>;
let active = false;
async function refresh() {
    if (!active) return;
    if (SelectedChannelStore.getVoiceChannelId()) return showToast({ text: "Leave voice before resetting the media engine" });
    try {
        const engine = MediaEngineStore.getMediaEngine() as any;
        if (typeof engine?.reconfigure !== "function") throw Error();
        await engine.reconfigure();
        showToast({ text: "Media engine reconfigured" });
    } catch { showToast({ text: "Media engine reset unavailable on this client" }); }
}
const settings = definePluginSettings({
    auto: { type: OptionType.BOOLEAN, description: "Reconfigure once at startup outside calls", default: false },
    refresh: { type: OptionType.COMPONENT, component: () => <Button onClick={refresh}>Reconfigure before sharing</Button> }
});

export default definePlugin({
    name: "FixScreenshare",
    description: "Reinitialize supported media engines after reload or from the toolbox before joining a call.",
    authors: [{ name: "Nightcord", id: 0n }, { name: "HexCord", id: 0n }],
    tags: ["Voice"],
    settings,
    toolboxActions: { "Reconfigure media engine": refresh },
    start() {
        active = true;
        if (settings.store.auto) timer = setTimeout(() => { if (!SelectedChannelStore.getVoiceChannelId()) refresh(); }, 5000);
    },
    stop() { active = false; clearTimeout(timer); }
});
