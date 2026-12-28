/*
 * TestCord, a Discord client mod
 * Copyright (c) 2026 Vendicated and contributors
 * SPDX-License-Identifier: GPL-3.0-or-later
 */
// HexCord adaptation of TestCord LivingAccent by sirphantom89
import { definePluginSettings } from "@api/Settings";
import definePlugin, { OptionType } from "@utils/types";

const settings = definePluginSettings({
    brand: {
        type: OptionType.BOOLEAN, default: false,
        description: "Also recolor Discord brand and theme accent variables",
        onChange: render
    }
});

let style: HTMLStyleElement | undefined;
let pending: HTMLImageElement | undefined;
let current = "";
let accent = "";

function reset() {
    if (pending) {
        pending.onload = pending.onerror = null;
        pending.removeAttribute("src");
        pending = undefined;
    }
    current = accent = "";
    render();
}

function render() {
    if (!style) return;
    const theme = settings.store.brand ? `:root,#app-mount{--brand-500:${accent}!important;--accent-color:${accent}!important}` : "";
    style.textContent = accent ? `.pd-shell{--pd-accent:${accent}!important}` + theme : "";
}

function sample(image: HTMLImageElement) {
    const canvas = document.createElement("canvas");
    canvas.width = canvas.height = 16;
    const ctx = canvas.getContext("2d");
    if (!ctx) return "";
    ctx.drawImage(image, 0, 0, 16, 16);
    const pixels = ctx.getImageData(0, 0, 16, 16).data;
    const sums = [0, 0, 0];
    let total = 0;
    for (let i = 0; i < pixels.length; i += 4) {
        const [r, g, b] = [pixels[i], pixels[i + 1], pixels[i + 2]];
        const weight = pixels[i + 3] * (1 + Math.max(r, g, b) - Math.min(r, g, b));
        total += weight;
        sums[0] += r * weight;
        sums[1] += g * weight;
        sums[2] += b * weight;
    }
    // A light tint keeps the accent legible against HexCord's graphite cards.
    return total ? "rgb(" + sums.map(v => Math.round(132 + v / total * (123 / 255))).join(",") + ")" : "";
}

export default definePlugin({
    name: "LivingAccent",
    description: "Match the HexCord panel accent to playing Spotify album art from Spotify’s image CDN.",
    authors: [{ name: "sirphantom89", id: 0n }, { name: "HexCord", id: 0n }],
    tags: ["Appearance","Media"],
    settings,
    flux: {
        SPOTIFY_PLAYER_STATE(event) {
            if (!style) return;
            const url = event.track?.album?.image?.url;
            if (!event.isPlaying || event.device?.is_active === false || typeof url !== "string"
                || !/^https:\/\/i\.scdn\.co\/image\/[a-f0-9]{32,80}$/i.test(url)) return reset();
            if (url === current) return;
            reset();
            current = url;
            const image = pending = new Image();
            image.crossOrigin = "anonymous";
            image.referrerPolicy = "no-referrer";
            image.onload = () => {
                if (pending !== image) return;
                pending = undefined;
                try {
                    accent = sample(image);
                    render();
                } catch {
                    // The client may disallow reading cross-origin canvas data.
                    accent = "";
                    render();
                }
            };
            image.onerror = () => { if (image === pending) pending = undefined; };
            image.src = url;
        }
    },
    start() {
        style ??= document.head.appendChild(document.createElement("style"));
    },
    stop() {
        reset();
        style?.remove();
        style = undefined;
    }
});
