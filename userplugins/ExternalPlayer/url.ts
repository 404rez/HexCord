/*
 * Vencord, a Discord client mod
 * Copyright (c) 2026 Vendicated and contributors
 * SPDX-License-Identifier: GPL-3.0-or-later
 */
// HexCord adaptation of Equicord src/equicordplugins/openInMpv/index.tsx
export function valid(input: unknown): input is string {
    if (typeof input !== "string" || input.length > 4096) return false;
    try {
        const url = new URL(input);
        return url.protocol === "https:" && !url.username && !url.password && !url.port &&
            ["cdn.discordapp.com", "media.discordapp.net"].includes(url.hostname) &&
            /^\/(?:ephemeral-)?attachments\/\d+\/\d+\/[^/]+\.(mp4|mov|webm|mkv|avi|m4v|ogv|oga|mp3|wav|flac|ogg|m4a|opus)$/i.test(url.pathname);
    } catch { return false; }
}
