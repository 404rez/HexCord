// HexCord port of Kittycord / src/kittycordplugins/kittycordMenu/index.tsx
/*
 * Kittycord, a Discord client mod
 * Copyright (c) 2025 Vendicated and contributors
 * SPDX-License-Identifier: GPL-3.0-or-later
 */
import definePlugin, { OptionType } from "@utils/types";
import { definePluginSettings } from "@api/Settings";
import { Button } from "@components/Button";
import { ChatBarButton } from "@api/ChatButtons";
import { openPluginModal } from "@components/settings";
import { plugins } from "@api/PluginManager";
import { Modal, SettingsRouter, closeModal, openModal } from "@webpack/common";

const key = "hc-library-menu";
const settings = definePluginSettings({
    favorites: { type: OptionType.STRING, default: "Onboarding,Bookmarks,ThemeCreator", description: "Pinned plugin names, separated by commas" }
});
export function pins() {
    return [...new Set(settings.store.favorites.split(",").map(n => n.trim()))].filter(n =>
        Object.hasOwn(plugins, n) && !plugins[n].hidden);
}
function Icon() { return <span aria-hidden="true" style={{ fontSize: 20 }}>✻</span>; }
function open() {
    openModal(props => <Modal {...props} title="HexCord">
        <div style={{ display: "flex", flexWrap: "wrap", gap: 6 }}>
            {Object.entries({ main: "HexCord", plugins: "Plugins", themes: "Themes", backup_restore: "Backups" }).map(([id, title]) =>
                <Button key={id} onClick={() => { props.onClose(); SettingsRouter.openUserSettings("vencord_" + id + "_panel"); }}>{title}</Button>)}
        </div>
        <p style={{ marginBlock: 12 }}>Pinned settings</p>
        {pins().map(name => <Button variant="secondary" key={name} onClick={() => { props.onClose(); openPluginModal(plugins[name]); }}>{name}</Button>)}
        <p style={{ marginBlock: 12 }}>Active tools</p>
        {Object.values(plugins).filter(p => !p.hidden && p.started && p.toolboxActions && typeof p.toolboxActions === "object")
            .sort((a,b) => a.name.localeCompare(b.name)).map(p => <details key={p.name}>
                <summary>{p.name}</summary>
                {Object.entries(p.toolboxActions!).map(([label, run]) => <Button key={label} variant="secondary"
                    onClick={() => { if (p.started && typeof run === "function") { props.onClose(); run(); } }}>{label}</Button>)}
            </details>)}
    </Modal>, { modalKey: key });
}

export default definePlugin({
    name: "KittycordMenu",
    description: "Open HexCord settings, favorite plugin panels and active toolbox actions directly from the chat bar.",
    authors: [{ name: "Kittycord", id: 0n }, { name: "HexCord", id: 0n }],
    tags: ["Utility"],
    settings,
    dependencies: ["ChatInputButtonAPI"],
    chatBarButton: { icon: Icon, render: ({ isMainChat }) => isMainChat ?
        <ChatBarButton tooltip="HexCord menu" onClick={open}><Icon/></ChatBarButton> : null },
    stop() { closeModal(key); }
});
