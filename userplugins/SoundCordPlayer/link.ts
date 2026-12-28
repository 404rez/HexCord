// SPDX-License-Identifier: GPL-3.0-or-later
// Only public track and playlist paths go to the official player.
export function publicLink(input: string) {
    if (typeof input !== "string" || input.length > 512) return;
    try {
        const url = new URL(input);
        if (!["https://soundcloud.com", "https://www.soundcloud.com", "https://m.soundcloud.com"].includes(url.origin) ||
            url.username || url.password || !/^\/[\w-]+\/(?:sets\/)?[\w-]+\/?$/.test(url.pathname)) return;
        return "https://soundcloud.com" + url.pathname.replace(/\/$/, "");
    } catch { return; }
}
