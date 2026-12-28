/*
 * Vencord, a Discord client mod
 * Copyright (c) 2026 Vendicated and contributors
 * SPDX-License-Identifier: GPL-3.0-or-later
 */
// HexCord adaptation of TestCord MacOsButtons.
import definePlugin, { OptionType } from "@utils/types";

let style: HTMLStyleElement | undefined;
export default definePlugin({
    name: "MacOsButtons",
    description: "Restyle existing Windows title bar controls as colored circles without replacing the native actions.",
    authors: [{ name: "Nightcord", id: 0n }],
    tags: ["Appearance"],
    start() {
        style ??= document.createElement("style");
        style.textContent = `
        [class*="winButtons_"] [class*="winButton_"] { position:relative; width:24px; background:none!important }
        [class*="winButtons_"] [class*="winButton_"]::before { content:""; position:absolute; inset:0; margin:auto; border-radius:50%; width:14px; height:14px; background:#ffbe38 }
        [class*="winButtons_"] [class*="winButton_"]:nth-last-child(2)::before { background:#28c840 }
        [class*="winButtons_"] [class*="winButton_"]:last-child::before { background:#ff605c }
        [class*="winButtons_"] [class*="winButton_"] svg { opacity:0; z-index:1; color:#151515; width:10px; height:10px }
        [class*="winButtons_"]:is(:hover,:focus-within) [class*="winButton_"] svg { opacity:1 }
        `;
        document.head.append(style);
    },
    stop() { style?.remove(); style = undefined; }
});
