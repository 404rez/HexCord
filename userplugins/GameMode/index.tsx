/*
 * Kittycord, a Discord client mod
 * Copyright (c) 2025 Vendicated and contributors
 * SPDX-License-Identifier: GPL-3.0-or-later
 */
// HexCord adaptation of Kittycord GameMode by Kittycord.
import { definePluginSettings } from "@api/Settings";
import definePlugin, { OptionType } from "@utils/types";

const settings = definePluginSettings({
    hiddenOnly: { type: OptionType.BOOLEAN, default: false, description: "Only when minimized or hidden", onChange: render },
    animations: { type: OptionType.BOOLEAN, default: true, description: "Pause animations", onChange: render },
    blur: { type: OptionType.BOOLEAN, default: true, description: "Remove backdrop blur", onChange: render },
});

let style: HTMLStyleElement | undefined;

function render() {
    if (!style) return;
    const { hiddenOnly, animations, blur } = settings.store;
    const idle = document.hidden || (!hiddenOnly && !document.hasFocus());
    const motion = animations ? "animation-play-state:paused!important;transition-duration:0s!important;" : "";
    const filter = blur ? "backdrop-filter:none!important;" : "";
    style.textContent = idle ? `#app-mount *,#app-mount *::before,#app-mount *::after{${motion}${filter}}` : "";
}

export default definePlugin({
    name: "GameMode",
    description: "Pause CSS motion and remove backdrop blur while Discord is in the background.",
    authors: [{ name: "Kittycord", id: 0n }, { name: "HexCord", id: 0n }],
    tags: ["Appearance","Utility"],
    settings,
    start() {
        style ??= document.head.appendChild(document.createElement("style"));
        document.addEventListener("visibilitychange", render);
        window.addEventListener("blur", render);
        window.addEventListener("focus", render);
        render();
    },
    stop() {
        document.removeEventListener("visibilitychange", render);
        window.removeEventListener("blur", render);
        window.removeEventListener("focus", render);
        style?.remove();
        style = undefined;
    }
});
