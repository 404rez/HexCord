// SPDX-License-Identifier: GPL-3.0-or-later
export function links(text: string) {
    const found = text.match(/https:\/\/[^\s<>"\x00-\x1f]+/gi) ?? [];
    const result = new Set<string>();
    for (const raw of found.slice(0,12)) {
        try {
            const url = new URL(raw.replace(/[.,;)]+$/, ""));
            if (url.protocol === "https:" && !url.username && !url.password && !url.port &&
                /^[a-z0-9.-]+\.[a-z]+$/i.test(url.hostname) && !/\.(local|internal|localhost)$/i.test(url.hostname))
                result.add(url.href);
        } catch { continue; }
    }
    return [...result].slice(0,4);
}
