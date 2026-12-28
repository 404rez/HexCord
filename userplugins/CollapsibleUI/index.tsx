/*
 * Vencord, a Discord client mod
 * Copyright (c) 2026 Vendicated and contributors
 * SPDX-License-Identifier: GPL-3.0-or-later
 */
// HexCord adaptation of Equicord CollapsibleUI by benjii.
import { definePluginSettings } from "@api/Settings";
import definePlugin, { OptionType } from "@utils/types";

const settings = definePluginSettings({
    channels: { type: OptionType.BOOLEAN, default: false, description: "Collapse the channel list", onChange: render },
    guilds: { type: OptionType.BOOLEAN, default: false, description: "Collapse the server rail", onChange: render },
    members: { type: OptionType.BOOLEAN, default: true, description: "Collapse the member list", onChange: render },
    buttons: { type: OptionType.BOOLEAN, default: false, description: "Collapse composer shortcuts", onChange: render },
});

let style: HTMLStyleElement | undefined;
let expanded = false;

function render() {
    if (!style) return;
    const { channels, guilds, members, buttons } = settings.store;
    const selectors = [
        channels && '[class*="sidebarList_"]',
        guilds && 'nav[class*="guilds_"]',
        members && '[class*="membersWrap_"]',
        buttons && '[class*="channelTextArea_"] [class*="buttons_"]'
    ].filter(Boolean);
    style.textContent = !expanded && selectors.length ? `
        @media (hover:hover) {
            :is(${selectors.join(",")}):not(:hover,:focus-within) {
                width:22px!important; min-width:22px!important; max-width:22px!important;
                overflow:hidden!important; opacity:.65; cursor:ew-resize;
            }
        }` : "";
}

function toggle(event: KeyboardEvent) {
    if (event.code !== "KeyU" || !event.altKey || !event.shiftKey || event.repeat || event.ctrlKey || event.metaKey) return;
    event.preventDefault();
    expanded = !expanded;
    render();
}

export default definePlugin({
    name: "CollapsibleUI",
    description: "Collapse side panels until hover or keyboard focus. Alt+Shift+U temporarily expands all panels.",
    authors: [{ name: "benjii", id: 0n }, { name: "HexCord", id: 0n }],
    tags: ["Appearance","Shortcuts"],
    settings,
    start() {
        style ??= document.head.appendChild(document.createElement("style"));
        window.addEventListener("keydown", toggle);
        render();
    },
    stop() {
        window.removeEventListener("keydown", toggle);
        expanded = false;
        style?.remove();
        style = undefined;
    }
});
