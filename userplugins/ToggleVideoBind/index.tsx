/*
 * Vencord, a Discord client mod
 * Copyright (c) 2025 Vendicated and contributors
 * SPDX-License-Identifier: GPL-3.0-or-later
 */
// HexCord adaptation of Equicord ToggleVideoBind by mochienya.
import { definePluginSettings } from "@api/Settings";
import definePlugin, { OptionType } from "@utils/types";
import { FluxDispatcher, MediaEngineStore, SelectedChannelStore } from "@webpack/common";

const settings = definePluginSettings({
    key: {
        type: OptionType.STRING, default: "V", description: "Shortcut letter (A–Z)",
        isValid: (value: string) => /^[a-z]$/i.test(value) || "Enter one letter."
    },
    control: { type: OptionType.BOOLEAN, default: true, description: "Require Ctrl" },
    alt: { type: OptionType.BOOLEAN, default: true, description: "Require Alt" },
    shift: { type: OptionType.BOOLEAN, default: false, description: "Require Shift" },
    offOnly: { type: OptionType.BOOLEAN, default: false, description: "Only turn off the camera" },
});

function toggle(event: KeyboardEvent) {
    if (!event.isTrusted || event.repeat || event.isComposing || event.defaultPrevented || event.metaKey
        || !document.hasFocus() || !SelectedChannelStore.getVoiceChannelId()) return;
    if (event.target instanceof Element && event.target.closest("textarea,input,select,[contenteditable],[role=textbox]")) return;
    const { key, control, alt, shift, offOnly } = settings.store;
    if (event.code !== "Key" + key.toUpperCase() || event.ctrlKey !== control || event.altKey !== alt || event.shiftKey !== shift) return;
    const enabled = MediaEngineStore.isVideoEnabled();
    if (!enabled && offOnly) return;
    event.preventDefault();
    FluxDispatcher.dispatch({ type: "MEDIA_ENGINE_SET_VIDEO_ENABLED", enabled: !enabled });
}

export default definePlugin({
    name: "ToggleVideoBind",
    description: "Toggle your camera during a call with a configurable shortcut. Defaults to Ctrl+Alt+V outside text inputs.",
    authors: [{ name: "mochienya", id: 0n }, { name: "HexCord", id: 0n }],
    tags: ["Shortcuts","Voice"],
    settings,
    start() { document.addEventListener("keydown", toggle); },
    stop() { document.removeEventListener("keydown", toggle); }
});
