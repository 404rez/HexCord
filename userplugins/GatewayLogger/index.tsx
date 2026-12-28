/*
 * Vencord, a Discord client mod
 * Copyright (c) 2025 Vendicated and contributors
 * SPDX-License-Identifier: GPL-3.0-or-later
 */
// HexCord adaptation of Illegalcord · src/illegalcordplugins/gatewayLogger/index.tsx
import definePlugin, { OptionType } from "@utils/types";
import { definePluginSettings } from "@api/Settings";
const settings = definePluginSettings({
    filter: { type: OptionType.STRING, default: "", description: "Optional comma-separated event names" },
    window: { type: OptionType.NUMBER, default: 5, min: 1, max: 60, description: "Seconds per summary" }
});
let active = false;
let timer: ReturnType<typeof setTimeout> | undefined;
const counts = new Map<string, number>();
function flush() {
    timer = undefined;
    if (active && counts.size) console.info("[HexCord] Gateway", Object.fromEntries(counts));
    counts.clear();
}

export default definePlugin({
    name: "GatewayLogger",
    description: "Batch gateway dispatch names and counts in the developer console without recording payloads.",
    authors: [{ name: "zastix and Death", id: 0n }, { name: "HexCord", id: 0n }],
    tags: ["Developers", "Console"],
    settings,
    patches: [{
        find: "[FAST CONNECT] successfully took over websocket",
        replacement: {
            match: /(?<![\w$.])\i(?:\.\i){0,2}\.unpack\(\i\)/,
            replace: "$self.count($&)"
        }
    }],
    start() { active = true; },
    stop() { active = false; clearTimeout(timer); timer = undefined; counts.clear(); },
    count<T extends { op?: number; t?: string; }>(packet: T) {
        if (!active || packet?.op !== 0 || !packet.t || !/^[A-Z_]{2,64}$/.test(packet.t)) return packet;
        const filter = settings.store.filter.trim();
        if (filter && !filter.toUpperCase().split(",").some(s => s.trim() === packet.t)) return packet;
        if (counts.size < 256 || counts.has(packet.t)) counts.set(packet.t, (counts.get(packet.t) ?? 0) + 1);
        timer ??= setTimeout(flush, 1000 * Math.max(1, settings.store.window));
        return packet;
    }
});
