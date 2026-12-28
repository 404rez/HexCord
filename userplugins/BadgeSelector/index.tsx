// HexCord port of OpenCord / src/testcordplugins/BadgesSelector/index.tsx
/*
 * Vencord, a Discord client mod
 * Copyright (c) 2026 Vendicated and contributors
 * SPDX-License-Identifier: GPL-3.0-or-later
 */
import definePlugin, { OptionType } from "@utils/types";
import { definePluginSettings } from "@api/Settings";
import { Button } from "@components/Button";
import { Menu, UserProfileStore, UserStore, useStateFromStores } from "@webpack/common";

interface Hidden { icon: string; name: string; }
const settings = definePluginSettings({ hidden: { type: OptionType.CUSTOM, default: {} as Record<string, Hidden[]> } });
let style: HTMLStyleElement | undefined;
export function css(rows: Hidden[]) {
    const selectors = rows.filter(r => /^[0-9a-f]{32}$/i.test(r.icon)).map(r => {
        const image = 'img[src*="/badge-icons/' + r.icon + '."]';
        return ':is([class*="userProfile_"],[class*="badges_"]) :is(a,button,[role="button"]):has(' + image + '),' +
            ':is([class*="userProfile_"],[class*="badges_"]) ' + image;
    });
    return selectors.length ? selectors.join(",") + "{display:none!important}" : "";
}
function refresh() {
    if (style) style.textContent = css(settings.store.hidden[UserStore.getCurrentUser()?.id] ?? []);
}
export function toggle(owner: string, icon: string, name: string) {
    if (!owner || owner !== UserStore.getCurrentUser()?.id || !/^[0-9a-f]{32}$/i.test(icon)) return;
    const rows = settings.store.hidden[owner] ?? [];
    const others = rows.filter(r => r.icon !== icon);
    settings.store.hidden = { ...settings.store.hidden, [owner]: others.length === rows.length ?
        [...rows, { icon, name }] : others };
    refresh();
}
function Panel() {
    const id = useStateFromStores([UserStore], () => UserStore.getCurrentUser()?.id);
    const { hidden } = settings.use(["hidden"]);
    return <div>
        <p>Open a profile first, then right-click the user to hide selected designs across all profiles in this client.</p>
        {(hidden[id] ?? []).map(row => <Button key={row.icon} onClick={() => toggle(id, row.icon, row.name)}>Show {row.name}</Button>)}
    </div>;
}

export default definePlugin({
    name: "BadgeSelector",
    description: "Choose individual badge designs to hide locally across profiles from any cached user menu.",
    authors: [{ name: ".q1, Jelly and Sami", id: 0n }, { name: "HexCord", id: 0n }],
    tags: ["Appearance"],
    settings, settingsAboutComponent: Panel,
    contextMenus: { "user-context"(items, { user }) {
        const owner = UserStore.getCurrentUser()?.id;
        const badges = user && UserProfileStore.getUserProfile(user.id)?.badges?.filter(b => /^[0-9a-f]{32}$/i.test(b.icon));
        if (!owner || !badges?.length) return;
        const hidden = settings.store.hidden[owner] ?? [];
        items.push(<Menu.MenuItem id="hc-badge-selector" label="Hide badge designs locally">
            {badges.map(b => <Menu.MenuCheckboxItem id={"hc-badge-" + b.id} key={b.id}
                checked={hidden.some(r => r.icon === b.icon)} label={b.description || b.id}
                action={() => toggle(owner,b.icon,b.id)}/>)}
        </Menu.MenuItem>);
    } },
    start() { style = document.createElement("style"); style.id = "hc-badge-selector"; document.head.append(style); refresh(); },
    flux: { CONNECTION_OPEN: refresh, LOGOUT() { if (style) style.textContent = ""; } },
    stop() { style?.remove(); style = undefined; }
});
