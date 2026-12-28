/*
 * Vencord, a Discord client mod
 * Copyright (c) 2024 Vendicated and contributors
 * SPDX-License-Identifier: GPL-3.0-or-later
 */
// HexCord adaptation of Equicord ThemeLibrary.
import definePlugin, { OptionType } from "@utils/types";
import { useState, useEffect, openModal, closeModal, Modal, TextInput } from "@webpack/common";
import { definePluginSettings } from "@api/Settings";
import { Button } from "@components/Button";
import { Settings, useSettings } from "@api/Settings";
import type { RenderModalProps } from "@vencord/discord-types";

const key = "hc-library";
const settings = definePluginSettings({
    favorites: { type: OptionType.CUSTOM, default: [] as string[] }
});
type Theme = Awaited<ReturnType<typeof VencordNative.themes.getThemesList>>[number];
function Library(props: RenderModalProps) {
    const [themes, populate] = useState<Theme[]>([]);
    const [query, search] = useState("");
    const [status, report] = useState("Reading themes…");
    const { favorites } = settings.use(["favorites"]);
    const { enabledThemes } = useSettings(["enabledThemes"]);
    useEffect(() => {
        let alive = true;
        VencordNative.themes.getThemesList().then(rows => {
            if (!alive) return;
            populate(rows.filter(t => t.fileName.endsWith(".css") && t.fileName !== "source.theme.css"));
            report("No matching local themes.");
        }).catch(() => { if (alive) report("Cannot read local themes."); });
        return () => { alive = false; };
    }, []);
    const rows = themes.filter(t => [t.name, t.description, t.author, t.fileName].join(" ").toLowerCase().includes(query.toLowerCase()))
        .sort((a, b) => Number(favorites.includes(b.fileName)) - Number(favorites.includes(a.fileName)) || a.fileName.localeCompare(b.fileName));
    return <Modal {...props} title="Local theme library" size="md">
        <TextInput value={query} onChange={search} placeholder="Search local themes"/>
        <div style={{ maxHeight: "56vh", overflow: "auto" }}>
            {!rows.length && status}
            {rows.map(t => {
                const id = t.fileName, on = enabledThemes.includes(id), star = favorites.includes(id);
                return <section key={id} style={{ display: "grid", gap: 6, paddingBlock: 12 }}>
                    <strong>{t.name || id} · {t.author}</strong>
                    <div>{t.description}</div>
                    <div style={{ display: "flex", gap: 8 }}>
                        <Button onClick={() => { Settings.enabledThemes = on ? enabledThemes.filter(n => n !== id) : [...enabledThemes, id]; }}>{on ? "Disable" : "Enable"}</Button>
                        <Button variant="secondary" onClick={() => { settings.store.favorites = star ? favorites.filter(n => n !== id) : [...favorites, id]; }}>{star ? "Unfavorite" : "Favorite"}</Button>
                    </div>
                </section>;
            })}
        </div>
    </Modal>;
}
function open() { openModal(props => <Library {...props}/>, { modalKey: key }); }

export default definePlugin({
    name: "ThemeLibrary",
    description: "Search installed themes by author, name or description. Mark favorites and toggle multiple themes independently.",
    authors: [{ name: "Fafa", id: 0n }, { name: "HexCord", id: 0n }],
    tags: ["Appearance"],
    settings,
    settingsAboutComponent: () => <Button onClick={open}>Local theme library</Button>,
    toolboxActions: { "Local theme library": open },
    stop() { closeModal(key); }
});
