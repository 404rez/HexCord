/*
 * Kittycord, a Discord client mod
 * Copyright (c) 2025 Vendicated and contributors
 * SPDX-License-Identifier: GPL-3.0-or-later
 */
// HexCord adaptation of Kittycord StreamProof by Kittycord and TheArmagan.
import { definePluginSettings } from "@api/Settings";
import definePlugin, { OptionType } from "@utils/types";
import { ApplicationStreamingStore, SelectedChannelStore, StreamerModeStore } from "@webpack/common";

const settings = definePluginSettings({
    sharing: { type: OptionType.BOOLEAN, default: true, description: "Also blur during your own live screen shares", onChange: refresh },
    auto: { type: OptionType.BOOLEAN, default: true, description: "Follow Discord Streamer Mode", onChange: refresh },
    always: { type: OptionType.STRING, default: "", description: "Always blur these channel IDs, separated by commas", onChange: refresh },
    except: { type: OptionType.STRING, default: "", description: "Exclude these channel IDs from automatic blur", onChange: refresh },
    media: { type: OptionType.BOOLEAN, default: true, description: "Blur message attachments", onChange: refresh },
    reveal: { type: OptionType.BOOLEAN, default: true, description: "Click a blurred item to reveal it until the channel changes" },
});

let style: HTMLStyleElement | undefined;
let manual = false;
let selector = "";
const revealed = "data-hc-revealed";

function refresh() {
    if (!style) return;
    document.querySelectorAll("[data-hc-revealed]").forEach(node => node.removeAttribute(revealed));
    const { auto, always, except, media } = settings.store;
    const id = SelectedChannelStore.getChannelId();
    const listed = (ids: string) => !!id && ids.split(/[\s,]+/).includes(id);
    const on = manual || listed(always) || ((auto && StreamerModeStore.enabled || settings.store.sharing && !!ApplicationStreamingStore?.getCurrentUserActiveStream?.()) && !listed(except));
    selector = on ? '[id^="message-content-"]' + (media ? ',[id^="message-accessories-"]' : "") : "";
    style.textContent = on ? `:is(${selector}):not([data-hc-revealed]){filter:blur(8px)!important}` : "";
}

function reveal(event: MouseEvent) {
    if (!selector || !settings.store.reveal || !(event.target instanceof Element)) return;
    const item = event.target.closest(selector);
    if (!item || item.hasAttribute(revealed)) return;
    event.preventDefault();
    event.stopPropagation();
    item.setAttribute(revealed, "");
}

function toggle(event: KeyboardEvent) {
    if (event.code !== "KeyP" || !event.altKey || !event.shiftKey || event.ctrlKey || event.metaKey || event.repeat) return;
    event.preventDefault();
    manual = !manual;
    refresh();
}

export default definePlugin({
    name: "StreamProof",
    description: "Blur messages and attachments in Streamer Mode or toggle manually with Alt+Shift+P.",
    authors: [{ name: "Kittycord and TheArmagan", id: 0n }, { name: "HexCord", id: 0n }],
    tags: ["Privacy","Shortcuts"],
    settings,
    start() {
        style ??= document.head.appendChild(document.createElement("style"));
        SelectedChannelStore.addChangeListener(refresh);
        StreamerModeStore.addChangeListener(refresh);
        ApplicationStreamingStore?.addChangeListener?.(refresh);
        document.addEventListener("click", reveal, true);
        window.addEventListener("keydown", toggle);
        refresh();
    },
    stop() {
        SelectedChannelStore.removeChangeListener(refresh);
        StreamerModeStore.removeChangeListener(refresh);
        ApplicationStreamingStore?.removeChangeListener?.(refresh);
        document.removeEventListener("click", reveal, true);
        window.removeEventListener("keydown", toggle);
        manual = false;
        refresh();
        style?.remove();
        style = undefined;
    }
});
