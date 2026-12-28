/*
 * Vencord, a Discord client mod
 * Copyright (c) 2026 Vendicated and contributors
 * SPDX-License-Identifier: GPL-3.0-or-later
 */
// HexCord adaptation of TestCord TopBar by f3tch.
import { definePluginSettings } from "@api/Settings";
import definePlugin, { OptionType } from "@utils/types";
import { findStoreLazy } from "@webpack";

const settings = definePluginSettings({
    clock: { type: OptionType.BOOLEAN, default: true, description: "Show the time", onChange: update },
    date: { type: OptionType.BOOLEAN, default: true, description: "Show the date", onChange: update },
    seconds: { type: OptionType.BOOLEAN, default: false, description: "Show seconds", onChange: update },
    hour12: { type: OptionType.BOOLEAN, default: false, description: "Use a 12-hour clock", onChange: update },
    ping: { type: OptionType.BOOLEAN, default: true, description: "Show gateway latency if available", onChange: update },
    separator: { type: OptionType.STRING, default: " · ", description: "Widget separator", onChange: update },
});

const gateway = findStoreLazy("GatewayConnectionStore") as { getPing?(): number; };
let label: HTMLSpanElement | undefined;
let timer: number | undefined;

function update() {
    if (!label || document.hidden) return;
    if (!label.isConnected) {
        const toolbar = document.querySelector('[class*="chat_"] [class*="toolbar_"],section[class*="title_"] [class*="toolbar_"]');
        toolbar?.prepend(label);
    }
    const now = new Date();
    const { clock, date, seconds, hour12, separator, ping } = settings.store;
    const parts: string[] = [];
    if (clock) parts.push(now.toLocaleTimeString(undefined, {
        hour: "numeric", minute: "2-digit", second: seconds ? "2-digit" : undefined, hour12
    }));
    if (date) parts.push(now.toLocaleDateString(undefined, { month: "short", day: "numeric" }));
    let latency: number | undefined;
    if (ping) {
        try {
            latency = gateway?.getPing?.();
        } catch {
            // Some Discord builds do not expose the gateway store.
        }
    }
    if (typeof latency === "number" && Number.isFinite(latency) && latency >= 0) parts.push(Math.round(latency) + " ms");
    const text = parts.join(separator.slice(0, 10));
    if (label.textContent !== text) label.textContent = label.title = text;
    label.hidden = !text;
}

export default definePlugin({
    name: "TopBar",
    description: "Show a clock, date and available gateway latency in the chat header.",
    authors: [{ name: "f3tch", id: 0n }, { name: "HexCord", id: 0n }],
    tags: ["Appearance","Utility"],
    settings,
    start() {
        if (label) return;
        label = document.createElement("span");
        label.style.cssText = "font:500 12px system-ui;font-variant-numeric:tabular-nums;max-width:18vw;overflow:hidden;text-overflow:ellipsis;white-space:nowrap;margin-inline:6px;color:var(--text-muted)";
        timer = window.setInterval(update, 1000);
        update();
    },
    stop() {
        window.clearInterval(timer);
        label?.remove();
        label = undefined;
    }
});
