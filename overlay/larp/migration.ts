// SPDX-License-Identifier: GPL-3.0-or-later
import { tabIcons, type TabIcon } from "../../hexcord/tabIcons";
import catalog from "../../hexcord/larpBadges.json";
import { ALL_BADGES, type LarpBadge } from "./badges";
import { badgeNumber } from "./directory";

const rename: Record<string, string> = {
    partner: "partnered-server-owner", bravery: "hypesquad-bravery", balance: "hypesquad-balance",
    brilliance: "hypesquad-brilliance", bug_hunter_1: "bug-hunter-level-1", bug_hunter_2: "bug-hunter-level-2",
    verified_dev: "early-verified-bot-developer", quest_completed: "completed-a-quest", quest_orb: "orbs-apprentice"
};
const nitro = ["discord-nitro", "nitro-bronze", "nitro-silver", "nitro-gold", "nitro-platinum", "nitro-diamond", "nitro-emerald", "nitro-ruby", "nitro-opal"];
function convert(id: string) {
    if (/^nitro_\d$/.test(id)) return nitro[Number(id.slice(6))];
    if (/^boost_\d$/.test(id)) return "server-boost-server-boost-" + id.slice(6);
    return rename[id] ?? id.replace(/_\d+_.+$/, "").replaceAll("_", "-");
}
type Legacy = { enabled?: boolean; slot?: number; looks?: Legacy[]; tabName?: string; tabIcon?: TabIcon;
    alias?: string; username?: string; tagline?: string; pronouns?: string; badges?: string[];
    order?: string[]; hidden?: string[]; nitro?: number; boost?: number };
export function migrate(raw?: Legacy) {
    const v = raw?.looks?.[raw.slot ?? 0] ?? raw ?? {};
    const list = (items?: string[]) => Array.isArray(items) ? items.filter(i => typeof i === "string") : [];
    const selected = list(v.badges);
    if (v.boost) selected.unshift("boost_" + v.boost);
    if (v.nitro) selected.unshift("nitro_" + v.nitro);
    const ordered = [...new Set([...list(v.order).filter(id => selected.includes(id)), ...selected])];
    const badges = ordered.map(convert).filter(id => ALL_BADGES.has(id));
    const hiddenBadges = list(v.hidden).flatMap(id => badgeNumber(convert(id)) ?? []);
    return {
        enabled: raw?.enabled === true, displayName: v.alias, username: v.username, tagline: v.tagline,
        pronouns: v.pronouns, tabName: v.tabName, badges, hiddenBadges,
        tabIcon: v.tabIcon && Object.hasOwn(tabIcons, v.tabIcon) ? v.tabIcon : "mask" as const
    };
}

// Reuse HexCord's bundled icons when Discord's hashed asset URLs change.
const localIcons = new Map(Object.entries(catalog).map(([id, badge]) => [convert(id), badge.icon]));
localIcons.set("active-developer", "data:image/svg+xml;base64,PHN2ZyB3aWR0aD0iMjQiIGhlaWdodD0iMjQiIHZpZXdCb3g9IjAgMCAyNCAyNCIgZmlsbD0ibm9uZSIgeG1sbnM9Imh0dHA6Ly93d3cudzMub3JnLzIwMDAvc3ZnIj4KPHBhdGggZD0iTTYuNDcyMTMgNEw0IDYuNDcyMTNWMTcuNTI3OUw2LjQ3MjE3IDIwSDE3LjUyNzhMMjAgMTcuNTI3OVY2LjQ3MjEzTDE3LjUyNzkgNEg2LjQ3MjEzWk0xMC44NTgyIDE2LjQyNTVIOC42NDU1MUM4LjY0NTUxIDE0LjU5NTIgNy4xNTY3IDEzLjEwNjQgNS4zMjY0MiAxMy4xMDY0VjEwLjg5MzZDNy4xNTY3IDEwLjg5MzYgOC42NDU1MSA5LjQwNDgzIDguNjQ1NTEgNy41NzQ1NEgxMC44NTgyQzEwLjg1ODIgOS4zOTA0MiA5Ljk2Njg0IDEwLjk5MDggOC42MTEyOSAxMkM5Ljk2Njg0IDEzLjAwOTMgMTAuODU4MiAxNC42MDk2IDEwLjg1ODIgMTYuNDI1NVpNMTguNjY2NyAxMy4xMDY0QzE2LjgzNjQgMTMuMTA2NCAxNS4zNDc2IDE0LjU5NTIgMTUuMzQ3NiAxNi40MjU1SDEzLjEzNDhDMTMuMTM0OCAxNC42MDk2IDE0LjAyNjMgMTMuMDA5MyAxNS4zODE4IDEyQzE0LjAyNjMgMTAuOTkwOCAxMy4xMzQ4IDkuMzkwNDIgMTMuMTM0OCA3LjU3NDU0SDE1LjM0NzZDMTUuMzQ3NiA5LjQwNDgzIDE2LjgzNjQgMTAuODkzNiAxOC42NjY3IDEwLjg5MzZWMTMuMTA2NFYxMy4xMDY0WiIgZmlsbD0iIzJFQTk2NyIvPgo8L3N2Zz4K");
export function iconFor(badge: LarpBadge) {
    return localIcons.get(badge.id) ?? badge.icon;
}
