/*
 * Vencord, a Discord client mod
 * Copyright (c) 2026 Vendicated and contributors
 * SPDX-License-Identifier: GPL-3.0-or-later
 */
// HexCord adaptation of Argon MusicalThemes.
import definePlugin, { OptionType } from "@utils/types";
import { definePluginSettings } from "@api/Settings";
const settings = definePluginSettings({
    spotify: { type: OptionType.BOOLEAN, default: true, description: "Use Spotify artwork", onChange: clear },
    youtube: { type: OptionType.BOOLEAN, default: true, description: "Use YouTube Music artwork", onChange: clear },
    strength: { type: OptionType.SLIDER, markers: [5, 10, 15, 20, 25, 30], default: 15, description: "Tint intensity", onChange: clear }
});
let pending: HTMLImageElement | undefined, current = "", style: HTMLStyleElement | undefined;
function clear() {
    if (pending) { pending.onload = pending.onerror = null; pending.removeAttribute("src"); }
    pending = undefined;
    current = "";
    style?.remove();
    style = undefined;
}
function coverURL(activities: any[] = []) {
    for (const a of activities) {
        if (a.type !== 2 || typeof a.assets?.large_image !== "string") continue;
        const raw = a.assets.large_image;
        if (settings.store.spotify && a.name === "Spotify" && /^spotify:[a-f0-9]{32,64}$/i.test(raw)) {
            return "https://i.scdn.co/image/" + raw.slice(8);
        }
        const id = raw.match(/(?:^https:\/\/|\/https\/)((?:lh3\.googleusercontent\.com|i\.ytimg\.com|lh3\.ggpht\.com)\/[\w\/.=+-]+)$/);
        if (id && settings.store.youtube && a.name === "YouTube Music") return "https://" + id[1];
    }
    return "";
}
function update(url: string) {
    if (url === current) return;
    clear();
    if (!url) return;
    current = url;
    const img = pending = new Image();
    img.crossOrigin = "anonymous";
    img.referrerPolicy = "no-referrer";
    img.onload = () => {
        if (img !== pending) return;
        try {
            const c = document.createElement("canvas");
            c.width = c.height = 40;
            const ctx = c.getContext("2d")!;
            ctx.drawImage(img, 0, 0, 40, 40);
            const data = ctx.getImageData(0, 0, 40, 40).data;
            const votes = new Map<string, number>();
            for (let i = 0; i < data.length; i += 4) {
                if (data[i + 3] < 128) continue;
                const rgb = [data[i], data[i + 1], data[i + 2]].map(n => Math.floor(n / 32) * 32 + 16);
                const key = rgb.join(" ");
                votes.set(key, (votes.get(key) ?? 0) + 1 + Math.max(...rgb) - Math.min(...rgb));
            }
            const color = [...votes].sort((a, b) => b[1] - a[1])[0]?.[0];
            if (!color) return;
            style = document.createElement("style");
            const tint = "color-mix(in srgb,rgb(" + color + ") " + Number(settings.store.strength) + "%,var(--background-primary,var(--background-base-low)))";
            style.textContent = '#app-mount [class*="chat_"]{--chat-background-default:' + tint + ';background-color:' + tint + '}';
            document.head.append(style);
        } catch { clear(); }
    };
    img.onerror = () => { if (pending === img) pending = undefined; };
    img.src = url;
}

export default definePlugin({
    name: "MusicalThemes",
    description: "Tint Discord with the dominant color of your current Spotify or YouTube Music cover. Fetches artwork only from the provider.",
    authors: [{ name: "Zarak", id: 0n }, { name: "HexCord", id: 0n }],
    tags: ["Appearance"],
    settings,
    flux: { SELF_PRESENCE_STORE_UPDATE({ activities }: { activities?: any[]; }) { update(coverURL(activities)); }, LOGOUT: clear },
    stop: clear
});
