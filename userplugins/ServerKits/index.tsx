/*
 * Kittycord adaptation for HexCord
 * Copyright (c) 2026 Vendicated and contributors
 * SPDX-License-Identifier: GPL-3.0-or-later
 */
import { Button } from "@components/Button";
import { isPluginEnabled, plugins } from "@api/PluginManager";
import { openPluginModal } from "@components/settings";
import { saveFile } from "@utils/web";
import { closeModal, GuildStore, Menu, Modal, openModal, PermissionsBits, PermissionStore, showToast, TextInput, useState } from "@webpack/common";
import definePlugin from "@utils/types";

const key = "hc-server-kits";
function available(name: string) {
    return Object.hasOwn(plugins, name) && !plugins[name].hidden && !plugins[name].required && name !== "ServerKits";
}
export function parse(text: string, id: string): string[] {
    if (text.length > 16384) throw Error();
    const kit = JSON.parse(text);
    if (kit.version !== 1 || kit.server !== id || !Array.isArray(kit.plugins) || kit.plugins.length > 40) throw Error();
    const selected = new Set<string>();
    for (const name of kit.plugins) {
        if (typeof name !== "string" || !available(name)) throw Error();
        selected.add(name);
    }
    return [...selected];
}
function Studio({ id }: { id: string; }) {
    const [names, select] = useState<string[]>([]);
    const [query, search] = useState("");
    const [review, viewing] = useState(false);
    const guild = GuildStore.getGuild(id);
    const manager = guild && PermissionStore.can(PermissionsBits.MANAGE_GUILD, guild);
    const matches = Object.keys(plugins).filter(n => available(n) && n.toLowerCase().includes(query.toLowerCase())).sort();
    async function read(file?: File) {
        if (!file) return;
        try {
            if (file.size > 16384) throw Error();
            select(parse(await file.text(), id));
            viewing(true);
        } catch { showToast({ text: "Expected a kit for this server with up to 40 installed optional plugins.", variant: "critical" }); }
    }
    function download() {
        if (!manager || !names.length || !PermissionStore.can(PermissionsBits.MANAGE_GUILD, guild)) return;
        const kit = JSON.stringify({ version: 1, server: id, plugins: names }, null, 2);
        saveFile(new File([kit], "HexCord-kit-" + id + ".json", { type: "application/json" }));
    }
    return <div style={{ color: "var(--text-normal)", display: "grid", gap: 8 }}>
        <p>Review recommendations for {guild?.name}. Files are unauthenticated. Nothing is enabled automatically.</p>
        <input aria-label="Review server kit" type="file" accept=".json" onChange={e => read(e.target.files?.[0])} />
        {manager && <Button disabled={!names.length} onClick={download}>Save kit · {names.length} selected</Button>}
        {manager && <Button variant="secondary" onClick={() => viewing(!review)}>{review ? "Edit kit" : "Preview kit"}</Button>}
        {manager && !review ? <div>
            <TextInput label="Choose plugins by name" value={query} onChange={search} />
            {matches.slice(0, 60).map(n => <label style={{ display: "block" }} key={n}>
                <input type="checkbox" checked={names.includes(n)} disabled={names.length >= 40 && !names.includes(n)}
                    onChange={e => select(e.target.checked ? [...names, n] : names.filter(x => x !== n))} /> {n}
            </label>)}
            {matches.length > 60 && <p>Refine your search to see more plugins.</p>}
        </div> : names.map(n => <Button variant="secondary" key={n} onClick={() => openPluginModal(plugins[n])}>
            {n} · {isPluginEnabled(n) ? "Enabled" : "Disabled"}
        </Button>)}
    </div>;
}
function menu(items: any[], { guild }: any) {
    if (guild) items.push(<Menu.MenuItem id={key} label="Server plugin kit" action={() =>
        openModal(props => <Modal {...props} title="Server plugin kit"><Studio id={guild.id} /></Modal>, { modalKey: key })} />);
}

export default definePlugin({
    name: "ServerKits",
    description: "Create or review a server-specific file of recommended plugins with links to their settings.",
    authors: [{ name: "Kittycord", id: 0n }],
    tags: ["Utility", "Servers"],
    contextMenus: { "guild-context": menu, "guild-header-popout": menu },
    stop() { closeModal(key); }
});
