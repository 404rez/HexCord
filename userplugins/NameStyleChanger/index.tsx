// HexCord port of TestCord / src/testcordplugins/NameStyleChanger/index.tsx
/*
 * Vencord, a Discord client mod
 * Copyright (c) 2026 Vendicated and contributors
 * SPDX-License-Identifier: GPL-3.0-or-later
 */
import definePlugin, { OptionType } from "@utils/types";
import { definePluginSettings } from "@api/Settings";
import { UserStore } from "@webpack/common";

let style: HTMLStyleElement | undefined;
const fonts = ["inherit", "serif", "monospace", "cursive", "system-ui"];
const settings = definePluginSettings({
    font: { type: OptionType.SELECT, description: "Name typeface", options: fonts.map(value => ({ value, label: value, default: value === "serif" })), onChange: render },
    color: { type: OptionType.STRING, default: "#a7e8d0", description: "Six-digit hex name color", onChange: render },
    accent: { type: OptionType.STRING, default: "#d9b8ff", description: "Six-digit effect color", onChange: render },
    effect: { type: OptionType.SELECT, description: "Name effect", options: ["Plain", "Glow", "Gradient", "Underline"].map(value =>
        ({ value, label: value, default: value === "Plain" })), onChange: render }
});
export function css(id: string) {
    const { font, color, accent, effect } = settings.store;
    if (!/^\d{1,20}$/.test(id) || !fonts.includes(font) || ![color, accent].every(s => /^#[0-9a-f]{6}$/i.test(s))) return "";
    const detail = effect === "Glow" ? "text-shadow:0 0 6px " + accent : effect === "Gradient" ?
        "background:linear-gradient(90deg," + color + "," + accent + ");background-clip:text;-webkit-text-fill-color:transparent" :
        effect === "Underline" ? "text-decoration:underline double " + accent : "";
    return '[id^="chat-messages-"]:has(img[class*="avatar_"][src*="/avatars/' + id + '/"]) h3 [class*="username_"],' +
        '[data-list-item-id$="___' + id + '"] [class*="name_"]{font-family:' + font + '!important;color:' + color + '!important;' + detail + '}';
}
function render() { if (style) style.textContent = css(UserStore.getCurrentUser()?.id); }

export default definePlugin({
    name: "NameStyleChanger",
    description: "Style your own chat and member display name locally with typefaces, colors and effects.",
    authors: [{ name: "x2b and SirPhantom89", id: 0n }, { name: "HexCord", id: 0n }],
    tags: ["Appearance"],
    settings,
    start() { style = document.createElement("style"); document.head.append(style); render(); },
    flux: { CONNECTION_OPEN: render, LOGOUT() { if (style) style.textContent = ""; } },
    stop() { style?.remove(); style = undefined; }
});
