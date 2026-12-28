// HexCord adaptation of nightcord · src/plugins/rpcStats/index.tsx
/*
 * Vencord, a Discord client mod
 * Copyright (c) 2024 Vendicated and contributors
 * SPDX-License-Identifier: GPL-3.0-or-later
 */
import definePlugin, { OptionType } from "@utils/types";
import { definePluginSettings } from "@api/Settings";
import { FluxDispatcher, UserStore } from "@webpack/common";
const settings = definePluginSettings({
    title: { type: OptionType.STRING, default: "Chat activity", description: "Public activity title" },
    daily: { type: OptionType.BOOLEAN, default: true, description: "Reset count at local midnight" }
});
const socketId = "hc-counts";
let running = false, total = 0, date = "", last = -1;
let timer: ReturnType<typeof setInterval> | undefined;
function reset() { total = 0; last = -1; date = new Date().toDateString(); }
function update() {
    if (settings.store.daily && date !== new Date().toDateString()) reset();
    if (total === last) return;
    last = total;
    const activity = {
        application_id: "0", type: 0, flags: 1, name: settings.store.title.trim().slice(0, 100) || "Chat activity",
        details: total + " messages sent " + (settings.store.daily ? "today" : "this session")
    };
    FluxDispatcher.wait(() => {
        if (running) FluxDispatcher.dispatch({ type: "LOCAL_ACTIVITY_UPDATE", socketId, activity });
    });
}

export default definePlugin({
    name: "RPCStats",
    description: "Publish your sent message count as Discord activity with a custom title and daily or session totals.",
    authors: [{ name: "Samwich", id: 0n }, { name: "HexCord", id: 0n }],
    tags: ["Utility"],
    settings,
    start() { running = true; reset(); update(); timer = setInterval(update, 60000); },
    stop() {
        running = false;
        clearInterval(timer);
        reset();
        FluxDispatcher.wait(() => {
            if (!running) FluxDispatcher.dispatch({ type: "LOCAL_ACTIVITY_UPDATE", socketId, activity: null });
        });
    },
    flux: {
        LOGOUT: reset,
        MESSAGE_CREATE({ message }) {
            if (message.author?.id === UserStore.getCurrentUser()?.id && !message.state) {
                if (settings.store.daily && date !== new Date().toDateString()) reset();
                total++;
            }
        }
    }
});
