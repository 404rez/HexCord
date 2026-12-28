// HexCord adaptation of nightcord · src/nightcordplugins/autoAFK/index.ts
/*
 * Nightcord, a Discord client mod
 * Copyright (c) 2026 Vendicated and contributors
 * SPDX-License-Identifier: GPL-3.0-or-later
 */
import definePlugin, { OptionType } from "@utils/types";
import { definePluginSettings } from "@api/Settings";
import { presence, resetPresence } from "../../prismdock/presence10";
import { SelectedChannelStore } from "@webpack/common";

const settings = definePluginSettings({
    minutes: { type: OptionType.NUMBER, default: 15, description: "Idle minutes before going invisible", min: 1, max: 720 },
    mouse: { type: OptionType.BOOLEAN, default: true, description: "Mouse movement counts as activity" },
    restore: { type: OptionType.SELECT, description: "Presence on return", options: [
        { label: "Previous status", value: "previous", default: true },
        { label: "Online", value: "online" }, { label: "Idle", value: "idle" }, { label: "Do not disturb", value: "dnd" }
    ] }
});
let last = 0;
let idle = false;
let timer: ReturnType<typeof setInterval> | undefined;
const events = ["pointermove", "pointerdown", "keydown", "wheel", "focus"];
function resume(e?: Event) {
    if (e?.type === "pointermove" && !settings.store.mouse) return;
    last = Date.now();
    if (idle) void presence("away", undefined, settings.store.restore);
    idle = false;
}
function tick() {
    if (SelectedChannelStore.getVoiceChannelId()) return resume();
    if (!idle && Date.now() - last >= Math.max(1, settings.store.minutes) * 60000) {
        idle = true;
        void presence("away", "invisible");
    }
}

export default definePlugin({
    name: "AutoAFK",
    description: "Switch to invisible after inactivity outside calls. Restore presence on return.",
    authors: [{ name: "Nightcord", id: 0n }, { name: "HexCord", id: 0n }],
    tags: ["Utility"],
    dependencies: ["UserSettingsAPI"],
    settings,
    start() {
        resume();
        for (const e of events) window.addEventListener(e, resume, { passive: true });
        timer = setInterval(tick, 10000);
    },
    stop() {
        clearInterval(timer);
        for (const e of events) window.removeEventListener(e, resume);
        idle = false;
        void presence("away");
    },
    flux: {
        LOGOUT() { idle = false; resetPresence(); },
        CONNECTION_OPEN() { resume(); }
    }
});
