/*
 * Vencord, a Discord client mod
 * Copyright (c) 2025 Vendicated and contributors
 * SPDX-License-Identifier: GPL-3.0-or-later
 */
// HexCord adaptation of Equicord CustomUserColors.
import definePlugin, { OptionType } from "@utils/types";
import { definePluginSettings } from "@api/Settings";
import { Menu, UserStore } from "@webpack/common";

// Local gradient support adapted from KittycordCosmetics and TestcordCosmetics (sirphantom89).
export function paint(value: string) {
    if (!/^#[a-f0-9]{6}(?:,#[a-f0-9]{6})?$/i.test(value)) return "";
    const [first, second] = value.split(",");
    return "color:" + first + "!important" + (second ?
        ";background-image:linear-gradient(90deg," + first + "," + second + ")!important;background-clip:text!important;-webkit-text-fill-color:transparent" : "");
}
let style: HTMLStyleElement | undefined;
const settings = definePluginSettings({
    accent: { type: OptionType.STRING, default: "#52cbac", description: "Second color for the custom gradient (#RRGGBB)",
        isValid: (s: string) => /^#[0-9a-f]{6}$/i.test(s) || "Enter #RRGGBB" },
    colors: { type: OptionType.CUSTOM, default: {} as Record<string, Record<string, string>> },
    dm: { type: OptionType.BOOLEAN, description: "Also color direct message rows", default: true, onChange: render },
    custom: { type: OptionType.STRING, default: "#b79bff", description: "Custom palette color (#RRGGBB)",
        isValid: (s: string) => /^#[0-9a-f]{6}$/i.test(s) || "Enter #RRGGBB" }
});
function render() {
    if (!style) return;
    const owner = UserStore.getCurrentUser()?.id;
    const rules: string[] = [];
    for (const [id, color] of Object.entries(owner ? settings.store.colors[owner] ?? {} : {})) {
        if (!/^\d{1,22}$/.test(id) || !paint(color)) continue;
        const avatar = ':has(img[src*="/avatars/' + id + '/"])';
        const targets = ['[id^="chat-messages-"]:has(img[class*="avatar_"][src*="/avatars/' + id + '/"]) h3 [class*="username_"]',
            '[data-list-item-id$="___' + id + '"] [class*="name_"]'];
        if (settings.store.dm) targets.push('[class*="channel_"]' + avatar + ' [class*="name_"]');
        rules.push(targets.join(",") + "{" + paint(color) + "}");
    }
    style.textContent = rules.join("\n");
}
export default definePlugin({
    name: "CustomUserColors",
    description: "Assign a local name color from the user menu for chat headers, members and direct messages.",
    authors: [{ name: "mochienya", id: 0n }, { name: "HexCord", id: 0n }],
    tags: ["Appearance"],
    settings,
    contextMenus: {
        "user-context"(children, { user }) {
            const owner = UserStore.getCurrentUser()?.id;
            if (!owner || !user) return;
            const palette = { Custom: settings.store.custom, Mint: "#52cbac", Rose: "#fc7198", Blue: "#729fff", Gradient: settings.store.custom + "," + settings.store.accent, Reset: "" };
            children.push(<Menu.MenuItem id="hc-local-color" label="Local name color">
                {Object.entries(palette).map(([name, color]) => <Menu.MenuItem key={name} id={"hc-color-" + name}
                    label={name === "Custom" ? name + " " + color : name} action={() => {
                        if (UserStore.getCurrentUser()?.id !== owner) return;
                        const users = { ...settings.store.colors[owner] };
                        if (color) users[user.id] = color;
                        else delete users[user.id];
                        settings.store.colors = { ...settings.store.colors, [owner]: users };
                        render();
                    }}/>)}
            </Menu.MenuItem>);
        }
    },
    start() { style ??= document.createElement("style"); document.head.append(style); render(); },
    flux: {
        CONNECTION_OPEN() { queueMicrotask(render); },
        LOGOUT() { if (style) style.textContent = ""; }
    },
    stop() { style?.remove(); style = undefined; }
});
