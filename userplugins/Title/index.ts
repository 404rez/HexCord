/*
 * Equicord, a Discord client mod
 * Copyright (c) 2024 Vendicated and contributors
 * SPDX-License-Identifier: GPL-3.0-or-later
 */
// HexCord adaptation of Equicord Title by Kyuuhachi
import { definePluginSettings } from "@api/Settings";
import definePlugin, { OptionType } from "@utils/types";

const settings = definePluginSettings({
    prefix: {
        type: OptionType.STRING, default: "HexCord", description: "Window title prefix",
        isValid: (value: string) => value.trim().length > 0 && value.length <= 80 || "Use 1 to 80 characters.",
        onChange: update
    },
    privateTitle: {
        type: OptionType.BOOLEAN, default: false, description: "Show only the prefix in the window title",
        onChange: update
    }
});

let observer: MutationObserver | undefined;
let original = "";
let lastWritten: string | undefined;

function update() {
    if (!observer) return;
    if (document.title !== lastWritten) original = document.title;
    const prefix = settings.store.prefix.trim().replace(/\s+/g, " ") || "HexCord";
    const rest = original.replace(/^Discord(?:\s*[-|•]\s*|$)/, "");
    const next = settings.store.privateTitle || !rest ? prefix : prefix + " | " + rest;
    if (document.title !== next) document.title = next;
    lastWritten = document.title;
}

export default definePlugin({
    name: "Title",
    description: "Set a custom window title prefix and optionally hide channel names.",
    authors: [{ name: "Kyuuhachi", id: 0n }, { name: "HexCord", id: 0n }],
    tags: ["Customisation","Privacy"],
    settings,
    start() {
        observer ??= new MutationObserver(update);
        update();
        observer.observe(document.querySelector("title")!, { childList: true, characterData: true, subtree: true });
    },
    stop() {
        observer?.disconnect();
        observer = undefined;
        if (document.title === lastWritten) document.title = original;
        lastWritten = undefined;
        original = "";
    }
});
