// HexCord port of Kittycord / src/kittycordplugins/communityHub/index.tsx
/*
 * Kittycord, a Discord client mod
 * Copyright (c) 2025 Vendicated and contributors
 * SPDX-License-Identifier: GPL-3.0-or-later
 */
import definePlugin, { OptionType } from "@utils/types";
import { definePluginSettings } from "@api/Settings";
import { Button } from "@components/Button";
import { plugins } from "@api/PluginManager";
import { openPluginModal } from "@components/settings";
import { Modal, closeModal, openModal, useEffect, useRef, useState } from "@webpack/common";

const key = "hc-community";
const repo = "https://github.com/404rez/PrismDock";
const picks = ["ThemeCreator", "ThemeLibrary", "Modes", "HelloKittyTheme"];
interface Update { sha: string; title: string; }
const settings = definePluginSettings({ favorites: { type: OptionType.CUSTOM, default: [] as Update[] } });
export function parse(data: any): Update[] {
    if (!Array.isArray(data)) throw Error("Invalid updates");
    return data.filter(c => /^[0-9a-f]{40}$/.test(c?.sha) && typeof c?.commit?.message === "string")
        .slice(0, 8).map(c => ({ sha: c.sha, title: c.commit.message.split("\n")[0].slice(0, 180) }));
}
function Panel() {
    const { favorites } = settings.use(["favorites"]);
    const [posts, show] = useState<Update[]>([]);
    const [status, say] = useState("");
    const pending = useRef<AbortController | null>(null);
    useEffect(() => () => pending.current?.abort(), []);
    async function refresh() {
        pending.current?.abort();
        const job = pending.current = new AbortController();
        say("Loading…");
        try {
            const res = await fetch("https://api.github.com/repos/404rez/PrismDock/commits?per_page=8",
                { credentials: "omit", redirect: "error", referrerPolicy: "no-referrer", signal: job.signal });
            if (!res.ok) throw Error();
            const list = parse(await res.json());
            if (!job.signal.aborted) { show(list); say(list.length + " updates"); }
        } catch { if (!job.signal.aborted) say("Updates unavailable. Open the project for news."); }
    }
    const rows = [...favorites, ...posts.filter(p => !favorites.some(f => f.sha === p.sha))];
    return <div style={{ display: "grid", gap: 8 }}>
        <a href={repo} target="_blank" rel="noopener noreferrer">HexCord project</a>
        <a href={repo + "/issues"} target="_blank" rel="noopener noreferrer">Issues and feedback</a>
        <Button onClick={refresh}>Load recent updates from GitHub</Button>
        <p role="status">{status}</p>
        {rows.filter(p => /^[0-9a-f]{40}$/.test(p.sha)).map(p => {
            const favorite = favorites.some(f => f.sha === p.sha);
            return <div key={p.sha}>
                <Button variant="secondary" onClick={() => {
                    settings.store.favorites = favorite ? favorites.filter(f => f.sha !== p.sha) : [p, ...favorites];
                }}>{favorite ? "Unsave" : "Save"}</Button>
                <a href={repo + "/commit/" + p.sha} target="_blank" rel="noopener noreferrer">{p.title}</a>
            </div>;
        })}
        <h3>Featured theme tools</h3>
        {picks.filter(n => Object.hasOwn(plugins,n)).map(n =>
            <Button key={n} variant="secondary" onClick={() => openPluginModal(plugins[n])}>{n}</Button>)}
    </div>;
}

export default definePlugin({
    name: "CommunityHub",
    description: "Browse HexCord project updates on request, save favorites and explore featured theme tools.",
    authors: [{ name: "Kittycord", id: 0n }, { name: "HexCord", id: 0n }],
    tags: ["Utility"],
    settings,
    toolboxActions: { "Open HexCord community"() {
        openModal(props => <Modal {...props} title="Community"><Panel/></Modal>, { modalKey: key });
    } },
    stop() { closeModal(key); }
});
