/*
 * Vencord, a Discord client mod
 * Copyright (c) 2025 Vendicated and contributors
 * SPDX-License-Identifier: GPL-3.0-or-later
 */
// HexCord adaptation of Kernixcord · src/kernixcordplugins/serverPinner/index.tsx
import definePlugin, { OptionType } from "@utils/types";
import { definePluginSettings } from "@api/Settings";
import { NavigationRouter, GuildStore, Menu, UserStore } from "@webpack/common";

const settings = definePluginSettings({
    pins: { type: OptionType.CUSTOM, default: {} as Record<string, string[]> }
});
export function toggle(owner: string, id: string) {
    if (UserStore.getCurrentUser()?.id !== owner) return;
    const current = settings.store.pins[owner] ?? [];
    settings.store.pins = { ...settings.store.pins,
        [owner]: current.includes(id) ? current.filter(key => key !== id) : [id, ...current] };
}

export default definePlugin({
    name: "ServerPinner",
    description: "Pin servers locally and jump to them from any server context menu.",
    authors: [{ name: "feelslove", id: 0n }, { name: "HexCord", id: 0n }],
    tags: ["Servers", "Shortcuts"],
    settings,
    contextMenus: {
        "guild-context"(children, { guild }) {
            const owner = UserStore.getCurrentUser()?.id;
            if (!owner || !guild) return;
            const ids = settings.store.pins[owner] ?? [];
            children.push(<Menu.MenuItem id="hc-pins" label="Pinned servers">
                <Menu.MenuItem id="hc-pin-toggle" label={ids.includes(guild.id) ? "Unpin this server" : "Pin this server"}
                    action={() => toggle(owner, guild.id)}/>
                {ids.map(id => {
                    const server = GuildStore.getGuild(id);
                    return <Menu.MenuItem key={id} id={"hc-pin-" + id} label={server?.name ?? "Remove unavailable server"}
                        action={() => {
                            if (owner !== UserStore.getCurrentUser()?.id) return;
                            if (server) NavigationRouter.transitionToGuild(id);
                            else toggle(owner, id);
                        }}/>;
                })}
            </Menu.MenuItem>);
        }
    }
});
