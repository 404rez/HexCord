/*
 * Equicord adaptation for HexCord
 * Copyright (c) 2024 Vendicated and contributors
 * SPDX-License-Identifier: GPL-3.0-or-later
 */
import { definePluginSettings } from "@api/Settings";
import { Button } from "@components/Button";
import { GuildStore, Menu } from "@webpack/common";
import definePlugin, { OptionType } from "@utils/types";

const settings = definePluginSettings({
    ids: { type: OptionType.STRING, default: "", description: "Server IDs to hide on this device, comma separated", onChange: () => refresh() }
});
let style: HTMLStyleElement | undefined;
export function hidden() {
    return [...new Set(settings.store.ids.split(/[,\s]+/).filter(id => /^\d{15,20}$/.test(id)))];
}
function refresh() {
    if (!style) return;
    style.textContent = hidden().map(id => {
        const selector = '[data-list-item-id="guildsnav___' + id + '"]';
        return selector + ', [class*="listItem_"]:has(> div > ' + selector + '){display:none!important}';
    }).join("\n");
}
function set(ids: string[]) {
    settings.store.ids = ids.join(",");
    refresh();
}
function menu(children: any[], { guild }: any) {
    if (!guild?.id) return;
    const ids = hidden();
    if (!ids.includes(guild.id)) children.push(<Menu.MenuItem id="hc-hide" label="Hide server icon" action={() => set([...ids, guild.id])} />);
    if (ids.length) children.push(<Menu.MenuItem id="hc-show" label="Restore hidden server">
        {ids.map(id => <Menu.MenuItem key={id} id={"hc-show-" + id} label={GuildStore.getGuild(id)?.name ?? id} action={() => set(ids.filter(x => x !== id))} />)}
    </Menu.MenuItem>);
}

export default definePlugin({
    name: "HideServers",
    description: "Hide individual server icons from the server rail and restore them from server menus or settings.",
    authors: [{ name: "bep", id: 0n }, { name: "Panniku", id: 0n }],
    tags: ["Utility", "Shortcuts"],
    settings,
    settingsAboutComponent: () => <Button onClick={() => set([])}>Restore all server icons</Button>,
    toolboxActions: { "Restore all server icons": () => set([]) },
    contextMenus: { "guild-context": menu, "guild-header-popout": menu },
    start() { style = document.createElement("style"); document.head.append(style); refresh(); },
    stop() { style?.remove(); style = undefined; }
});
