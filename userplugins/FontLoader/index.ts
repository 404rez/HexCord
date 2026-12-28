/*
 * Equicord, a Discord client mod
 * Copyright (c) 2025 Vendicated and contributors
 * SPDX-License-Identifier: GPL-3.0-or-later
 */
// HexCord adaptation of Equicord FontLoader by vmohammad
import { definePluginSettings } from "@api/Settings";
import definePlugin, { OptionType } from "@utils/types";

const settings = definePluginSettings({
    family: {
        type: OptionType.STRING, default: "Segoe UI",
        description: "Exact font family name, for example Segoe UI or Roboto",
        isValid: (value: string) => valid(value.trim()) || "Use letters, digits, spaces or hyphens (up to 80 characters).",
        onChange: render
    },
    google: {
        type: OptionType.BOOLEAN, default: false,
        description: "Request this family from Google Fonts over the network. Leave off for installed fonts.",
        onChange: render
    },
    code: { type: OptionType.BOOLEAN, default: false, description: "Apply to code blocks too", onChange: render }
});

let style: HTMLStyleElement | undefined;

function valid(value: string) {
    return /^[\p{L}\p{M}\p{N} -]{1,80}$/u.test(value);
}

function render() {
    if (!style) return;
    const { family, google, code } = settings.store;
    const name = family.trim();
    if (!valid(name)) {
        style.textContent = "";
        return;
    }
    const remote = google
        ? `@import url("https://fonts.googleapis.com/css2?family=${encodeURIComponent(name)}&display=swap");`
        : "";
    const fonts = ["primary", "display", "headline"];
    if (code) fonts.push("code");
    style.textContent = remote + ":root, body, #app-mount, .theme-dark, .theme-light {" +
        fonts.map(key => `--font-${key}:"${name}",${key === "code" ? "monospace" : "sans-serif"}!important;`).join("") + "}";
}

export default definePlugin({
    name: "FontLoader",
    description: "Choose an installed font or opt in to Google Fonts, with separate control for code blocks.",
    authors: [{ name: "vmohammad", id: 0n }, { name: "HexCord", id: 0n }],
    tags: ["Appearance","Accessibility","Customisation"],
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
