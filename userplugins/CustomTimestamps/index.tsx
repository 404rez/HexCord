/*
 * Vencord, a Discord client mod
 * Copyright (c) 2025 Vendicated and contributors
 * SPDX-License-Identifier: GPL-3.0-or-later
 */
// HexCord adaptation of Equicord CustomTimestamps by Rini, nvhhr, Suffocate and Obsidian.
import { definePluginSettings } from "@api/Settings";
import definePlugin, { OptionType } from "@utils/types";
import { moment } from "@webpack/common";

const settings = definePluginSettings({
    cozy: { type: OptionType.STRING, default: "MMM D, HH:mm", description: "Cozy format, e.g. YYYY-MM-DD HH:mm", onChange: refresh },
    compact: { type: OptionType.STRING, default: "HH:mm:ss", description: "Compact format", onChange: refresh },
    utc: { type: OptionType.BOOLEAN, default: false, description: "Use UTC", onChange: refresh },
});

const selector = '[id^="chat-messages-"] time[datetime]';
let observer: MutationObserver | undefined;
let style: HTMLStyleElement | undefined;

function format(node: Element) {
    if (!node.matches(selector)) {
        node.removeAttribute("data-hc-time");
        return;
    }
    const instant = new Date(node.getAttribute("datetime")!);
    if (!Number.isFinite(instant.getTime())) return;
    const { compact, cozy, utc } = settings.store;
    const pattern = node.closest('[class*="compact_"]') ? compact : cozy;
    const date = moment(instant);
    if (utc) date.utc();
    const text = date.format(pattern.slice(0, 100));
    if (text) node.setAttribute("data-hc-time", text);
}

function refresh() {
    if (style) document.querySelectorAll(selector).forEach(format);
}

export default definePlugin({
    name: "CustomTimestamps",
    description: "Customize visible chat timestamp formats in compact and cozy layouts using Moment patterns.",
    authors: [{ name: "Rini, nvhhr, Suffocate and Obsidian", id: 0n }, { name: "HexCord", id: 0n }],
    tags: ["Appearance","Customisation"],
    settings,
    start() {
        if (style) return;
        style = document.head.appendChild(document.createElement("style"));
        style.textContent = 'time[data-hc-time]{font-size:0!important} time[data-hc-time]::after{content:attr(data-hc-time);font-size:.75rem;font-variant-numeric:tabular-nums}';
        observer = new MutationObserver(records => {
            for (const record of records) {
                if (record.type === "attributes" && record.target instanceof Element) format(record.target);
                for (const node of record.addedNodes) if (node instanceof Element) {
                    if (node.tagName === "TIME") format(node);
                    node.querySelectorAll(selector).forEach(format);
                }
            }
        });
        observer.observe(document.body, { subtree: true, childList: true, attributeFilter: ["datetime"] });
        refresh();
    },
    stop() {
        observer?.disconnect();
        observer = undefined;
        style?.remove();
        style = undefined;
        document.querySelectorAll("[data-hc-time]").forEach(el => el.removeAttribute("data-hc-time"));
    }
});
