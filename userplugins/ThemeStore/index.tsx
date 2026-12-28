/*
 * Vencord, a Discord client mod
 * Copyright (c) 2026 Vendicated and contributors
 * SPDX-License-Identifier: GPL-3.0-or-later
 */
// HexCord adaptation of OpenCord src/testcordplugins/ThemeStore/index.tsx
import definePlugin from "@utils/types";
import { Button } from "@components/Button";
import { Settings } from "@api/Settings";
import { useState, useEffect, TextInput } from "@webpack/common";
import { isPluginEnabled } from "@api/PluginManager";
type Theme = { name: string; author?: { github_name?: string }; tags?: string[]; source: string; description?: string };
export function sourceURL(input: string) {
    try {
        const url = new URL(input);
        if (url.protocol !== "https:" || url.port || url.username || url.password || url.search || url.hash) return;
        if (url.hostname === "github.com") {
            if (!/^\/[^/]+\/[^/]+\/blob\//.test(url.pathname)) return;
            url.hostname = "raw.githubusercontent.com";
            url.pathname = url.pathname.replace("/blob/", "/");
        }
        if (url.hostname === "raw.githubusercontent.com" && url.pathname.endsWith(".css")) return url.href;
    } catch { return; }
}
const jobs = new Set<AbortController>();
function Panel() {
    const [themes, set] = useState<Theme[]>([]);
    const [message, report] = useState("");
    const [query, search] = useState("");
    const [limit, page] = useState(20);
    const [links, refresh] = useState(Settings.themeLinks);
    useEffect(() => {
        const request = new AbortController();
        jobs.add(request);
        void (async () => {
            try {
                const response = await fetch("https://raw.githubusercontent.com/Equicord/EquiThemesAPI/main/themes.json", {
                    credentials: "omit", redirect: "error", signal: AbortSignal.any([request.signal, AbortSignal.timeout(15000)])
                });
                if (!response.ok) throw Error();
                const data = await response.json();
                const rows = data.filter((t: any) => typeof t?.name === "string" && (!t.type || t.type === "theme") && sourceURL(t.source));
                if (!request.signal.aborted) { set(rows); report(rows.length + " compatible themes"); }
            } catch { if (!request.signal.aborted) report("Theme catalog unavailable"); }
            finally { jobs.delete(request); }
        })();
        return () => request.abort();
    }, []);
    const matches = themes.filter(t => [t.name, t.description, t.author?.github_name, ...(Array.isArray(t.tags) ? t.tags : [])].join(" ").toLowerCase().includes(query.toLowerCase()));
    function install(url: string) {
        if (!isPluginEnabled("ThemeStore") || !confirm("Trust this online stylesheet and future changes? Remote CSS can request external resources.\n"+url)) return;
        if (!Settings.themeLinks.includes(url)) Settings.themeLinks = [...Settings.themeLinks, url];
        refresh([...Settings.themeLinks]);
        report("Saved. Review online themes under Themes.");
    }
    return <><TextInput value={query} onChange={v => { search(v); page(20); }} aria-label="Search themes" placeholder="Theme, author or tag"/>
        <p role="status">{message}</p>
        {matches.slice(0, limit).map((theme, index) => {
            const url = sourceURL(theme.source)!;
            return <div key={index}><a href={url} target="_blank" rel="noreferrer">{theme.name}</a>
                <p>{String(theme.description ?? "").slice(0, 200)}</p>
                <Button disabled={links.includes(url)} onClick={() => install(url)}>{links.includes(url) ? "Saved" : "Add online theme"}</Button></div>;
        })}
        {matches.length > limit && <Button onClick={() => page(limit + 20)}>Load more</Button>}</>;
}

export default definePlugin({
    name: "ThemeStore",
    description: "Browse EquiThemes, filter by author or tag and save selected GitHub themes to your online theme list.",
    authors: [{ name: "ThemeStore Plugin", id: 0n }, { name: "HexCord", id: 0n }],
    tags: ["Appearance"],
    settingsAboutComponent: () => isPluginEnabled("ThemeStore") ? <Panel/> : <p>Enable ThemeStore to load the public EquiThemes directory.</p>,
    stop() { for (const request of jobs) request.abort(); jobs.clear(); }
});
