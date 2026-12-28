/*
 * Vencord, a Discord client mod
 * Copyright (c) 2024 Vendicated and contributors
 * SPDX-License-Identifier: GPL-3.0-or-later
 */
// HexCord adaptation of TestCord ScreenshareKeybind.
import definePlugin, { OptionType } from "@utils/types";
import { SelectedChannelStore, showToast } from "@webpack/common";
import { definePluginSettings } from "@api/Settings";

const settings = definePluginSettings({
    letter: { type: OptionType.STRING, default: "S", description: "Ctrl+Alt plus one letter",
        isValid: (value: string) => /^[a-z]$/i.test(value) || "Enter one letter" }
});
function trigger(event: KeyboardEvent) {
    if (!event.isTrusted || !event.ctrlKey || !event.altKey || event.shiftKey || event.metaKey ||
        event.defaultPrevented || event.repeat || event.isComposing || event.code !== "Key" + settings.store.letter.toUpperCase() ||
        !SelectedChannelStore.getVoiceChannelId() || !document.hasFocus()) return;
    if (event.target instanceof Element && event.target.closest("input,textarea,select,[contenteditable],[role=textbox]")) return;
    const button = document.querySelector<HTMLElement>('[aria-label="Share Your Screen" i], [aria-label="Share Screen" i], [aria-label="Screen Share" i]');
    if (!button || !button.getClientRects().length || button.getAttribute("aria-pressed") === "true")
        return showToast({ text: "Screen share control unavailable. Use the call panel." });
    event.preventDefault();
    button.click();
}

export default definePlugin({
    name: "ScreenshareKeybind",
    description: "Open the screen picker during a call with Ctrl+Alt+S or another selected letter.",
    authors: [{ name: "x2b", id: 0n }, { name: "HexCord", id: 0n }],
    tags: ["Voice"],
    settings,
    start() { document.addEventListener("keydown", trigger); },
    stop() { document.removeEventListener("keydown", trigger); }
});
