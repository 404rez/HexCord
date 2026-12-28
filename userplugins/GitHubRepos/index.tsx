// HexCord adaptation of Endcord · src/plugins/githubRepos/index.tsx
/*
 * Endcord, a Discord client mod
 * Copyright (c) 2025 Vendicated and contributors
 * SPDX-License-Identifier: GPL-3.0-or-later
 */

import { NavContextMenuPatchCallback } from "@api/ContextMenu";
import { definePluginSettings } from "@api/Settings";
import definePlugin, { OptionType } from "@utils/types";
import type { RenderModalProps } from "@vencord/discord-types";
import { closeModal, Menu, Modal, openModal, UserProfileStore, useEffect, useState } from "@webpack/common";

const key = "hc-public-repositories";
const settings = definePluginSettings({
    showStars: { type: OptionType.BOOLEAN, description: "Show repository stars", default: true },
    showLanguage: { type: OptionType.BOOLEAN, description: "Show repository languages", default: true }
});
interface Repo { name: string; language?: string; stargazers_count: number; }
function Repositories({ login, ...props }: RenderModalProps & { login: string; }) {
    const [rows, setRows] = useState<Repo[]>([]);
    const [info, setInfo] = useState("Loading public repositories…");
    const { showStars, showLanguage } = settings.use(["showStars", "showLanguage"]);
    useEffect(() => {
        const job = new AbortController();
        fetch("https://api.github.com/users/" + login + "/repos?sort=updated&per_page=50",
            { signal: job.signal, credentials: "omit", redirect: "error", referrerPolicy: "no-referrer" })
            .then(async res => {
                if (!res.ok) throw Error("GitHub request failed");
                const repos: Repo[] = await res.json();
                if (job.signal.aborted) return;
                setRows(repos);
                setInfo(repos.length ? "Recently updated" : "No public repositories.");
            }).catch(() => { if (!job.signal.aborted) setInfo("Could not load repositories. GitHub may be rate limiting requests."); });
        return () => job.abort();
    }, [login]);
    return <Modal {...props} title={"GitHub · " + login} size="md">
        <p>{info}</p>
        {rows.map(repo => <p key={repo.name} style={{ marginBlock: 12 }}>
            <a target="_blank" rel="noopener noreferrer" href={"https://github.com/" + login + "/" + encodeURIComponent(repo.name)}>{repo.name}</a>
            {showLanguage && repo.language && " · " + repo.language}{showStars && " · ★ " + repo.stargazers_count}
        </p>)}
    </Modal>;
}
const menu: NavContextMenuPatchCallback = (children, { user }) => {
    const login = user && UserProfileStore.getUserProfile(user.id)?.connectedAccounts?.find(c => c.type === "github")?.name;
    if (!login || !/^[a-z0-9-]{1,39}$/i.test(login)) return;
    children.push(<Menu.MenuItem id={key} label="Load public GitHub repositories"
        action={() => openModal(props => <Repositories {...props} login={login}/>, { modalKey: key })}/>);
};
export default definePlugin({
    name: "GitHubRepos",
    description: "Load recent public repositories from GitHub on demand from a linked user profile menu.",
    authors: [{ name: "rootpoi", id: 0n }, { name: "kraethis", id: 0n }],
    settings,
    contextMenus: { "user-context": menu, "user-profile-actions": menu },
    stop() { closeModal(key); }
});
