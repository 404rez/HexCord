/*
 * Endcord, a Discord client mod
 * Copyright (c) 2026 Vendicated and contributors
 * SPDX-License-Identifier: GPL-3.0-or-later
 */
// HexCord adaptation of Endcord ThemeStudio by rootpoi.
import { definePluginSettings } from "@api/Settings";
import definePlugin, { OptionType } from "@utils/types";
import { saveFile } from "@utils/web";

const settings = definePluginSettings({
    surface: { type: OptionType.STRING, default: "#17181b", description: "Chat surface (six-digit hex)", onChange: render },
    sidebar: { type: OptionType.STRING, default: "#111215", description: "Side panel color (six-digit hex)", onChange: render },
    accent: { type: OptionType.STRING, default: "#9cbaf5", description: "Link and accent color (six-digit hex)", onChange: render },
    radius: { type: OptionType.SLIDER, default: 8, description: "Corner radius in pixels", markers: [0,4,8,12,16,20], onChange: render },
    glass: { type: OptionType.BOOLEAN, default: false, description: "Translucent context menus", onChange: render },
    exportTheme: {
        type: OptionType.COMPONENT,
        component: () => <button type="button" style={{ color: "var(--text-link)" }}
            onClick={() => saveFile(new File([design()], "HexCord-Studio.theme.css", { type: "text/css" }))}>Export theme CSS</button>
    },
});

let style: HTMLStyleElement | undefined;

function design() {
    const { surface, sidebar, accent, radius, glass } = settings.store;
    const color = (value: string, fallback: string) => /^#[0-9a-f]{6}$/i.test(value) ? value : fallback;
    const base = color(surface, "#17181b");
    const panel = color(sidebar, "#111215");
    const brand = color(accent, "#9cbaf5");
    const round = Math.max(0, Math.min(20, Number(radius)));
    return `/** @name HexCord Studio */
#app-mount {
    --background-primary:${base}; --background-base-low:${base};
    --background-secondary:${panel}; --background-base-lower:${panel};
    --text-link:${brand}; --brand-500:${brand};
}
#app-mount [class*="chatContent_"] { background-color:${base}!important }
#app-mount :is([class*="sidebarList_"], [class*="members_"]) { background-color:${panel}!important }
#app-mount :is([role="menu"], [class*="channelTextArea_"]) { border-radius:${round}px!important }
${glass ? `#app-mount [role="menu"] { background-color:${panel}dc!important; backdrop-filter:blur(14px) }` : ""}`;
}

function render() {
    if (style) style.textContent = design();
}

export default definePlugin({
    name: "ThemeStudio",
    description: "Customize Discord surfaces, accent colors and corners, then export your design as a local CSS theme.",
    authors: [{ name: "rootpoi", id: 0n }, { name: "HexCord", id: 0n }],
    tags: ["Appearance","Customisation"],
    settings,
    start() {
        style ??= document.head.appendChild(document.createElement("style"));
        render();
    },
    stop() {
        style?.remove();
        style = undefined;
    }
});
