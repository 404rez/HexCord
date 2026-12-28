/*
 * Vencord, a Discord client mod
 * Copyright (c) 2026 Vendicated and contributors
 * SPDX-License-Identifier: GPL-3.0-or-later
 */
// HexCord adaptation of evencord LiveWallpaper by Esharq contributors.
import { definePluginSettings } from "@api/Settings";
import definePlugin, { OptionType } from "@utils/types";
import { del, get, set } from "@api/DataStore";
import { showToast } from "@webpack/common";

const settings = definePluginSettings({
    pick: {
        type: OptionType.COMPONENT,
        component: () => <div>
            <label>Wallpaper file (up to 25 MB) <input type="file" accept="image/png,image/jpeg,image/webp,image/gif,video/webm,video/mp4"
                onChange={event => {
                    const file = event.currentTarget.files?.[0];
                    if (file) void save(file);
                }} /></label>
            <button type="button" onClick={() => save()} style={{ color: "var(--text-link)" }}>Remove wallpaper</button>
        </div>
    },
    opacity: { type: OptionType.SLIDER, default: 12, description: "Opacity (%)", markers: [5,10,20,30,40], onChange: adjust },
    blur: { type: OptionType.SLIDER, default: 0, description: "Blur in pixels", markers: [0,2,4,8,12], onChange: adjust },
    brightness: { type: OptionType.SLIDER, default: 100, description: "Brightness (%)", markers: [30,60,100,150,200], onChange: adjust },
});

const key = "hc-wallpaper-v1";
let enabled = false;
let generation = 0;
let media: HTMLImageElement | HTMLVideoElement | undefined;
let url: string | undefined;
let videoHost: HTMLDivElement | undefined;

function valid(file: Blob) {
    return file.size <= 25 * 1024 * 1024 && /^(image\/(png|jpeg|webp|gif)|video\/(mp4|webm))$/.test(file.type);
}

async function save(file?: File) {
    if (file && !valid(file)) return showToast({ text: "Choose an image or video up to 25 MB.", variant: "critical" });
    try {
        if (file) await set(key, file.slice(0, file.size, file.type));
        else await del(key);
        if (enabled) void load();
    } catch {
        showToast({ text: "Could not save your wallpaper.", variant: "critical" });
    }
}

function remove() {
    generation++;
    if (media instanceof HTMLVideoElement) media.pause();
    media?.remove();
    videoHost?.remove();
    videoHost = undefined;
    media = undefined;
    if (url) URL.revokeObjectURL(url);
    url = undefined;
}

function adjust() {
    if (!media) return;
    const { opacity, blur, brightness } = settings.store;
    media.style.opacity = String(Math.min(40, opacity) / 100);
    media.style.filter = `blur(${blur}px) brightness(${brightness}%)`;
}

function playback() {
    if (!(media instanceof HTMLVideoElement)) return;
    if (document.hidden || !document.hasFocus() || window.matchMedia("(prefers-reduced-motion: reduce)").matches) media.pause();
    else void media.play().catch(() => { /* Keep the poster frame when autoplay is unavailable. */ });
}

async function load() {
    remove();
    const id = generation;
    try {
        const file = await get<Blob>(key);
        if (!enabled || generation !== id || !file || !valid(file)) return;
        media = document.createElement(file.type.startsWith("video") ? "video" : "img");
        if (media instanceof HTMLVideoElement) {
            media.muted = media.loop = media.playsInline = true;
        }
        media.setAttribute("aria-hidden", "true");
        media.style.cssText = "position:fixed;inset:0;width:100%;height:100%;object-fit:cover;pointer-events:none;z-index:2000";
        media.src = url = URL.createObjectURL(file);
        if (media instanceof HTMLVideoElement) {
            // Keep decorative playback out of chat media queries, including idle-video detection.
            videoHost = document.body.appendChild(document.createElement("div"));
            videoHost.attachShadow({ mode: "open" }).append(media);
        } else document.body.append(media);
        adjust();
        playback();
    } catch {
        if (enabled && generation === id) showToast({ text: "Could not load your wallpaper.", variant: "critical" });
    }
}

export default definePlugin({
    name: "LiveWallpaper",
    description: "Use a local photo or muted looping video as a translucent wallpaper. Select a file in settings.",
    authors: [{ name: "Esharq contributors", id: 0n }, { name: "HexCord", id: 0n }],
    tags: ["Appearance","Customisation"],
    settings,
    start() {
        enabled = true;
        window.addEventListener("focus", playback);
        window.addEventListener("blur", playback);
        document.addEventListener("visibilitychange", playback);
        void load();
    },
    stop() {
        enabled = false;
        window.removeEventListener("focus", playback);
        window.removeEventListener("blur", playback);
        document.removeEventListener("visibilitychange", playback);
        remove();
    }
});
