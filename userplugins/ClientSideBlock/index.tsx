// HexCord port of Equicord / src/equicordplugins/clientSideBlock/index.tsx
/*
 * Vencord, a Discord client mod
 * Copyright (c) 2024 Vendicated and contributors
 * SPDX-License-Identifier: GPL-3.0-or-later
 */
import definePlugin, { OptionType } from "@utils/types";
import { definePluginSettings } from "@api/Settings";
import { Button } from "@components/Button";
import { ChannelStore, Menu, UserStore, useStateFromStores } from "@webpack/common";

const settings = definePluginSettings({
    hidden: { type: OptionType.CUSTOM, default: {} as Record<string, string[]>, onChange: render },
    dm: { type: OptionType.BOOLEAN, default: true, description: "Hide matching one-to-one DM rows", onChange: render },
    members: { type: OptionType.BOOLEAN, default: true, description: "Hide matching member rows", onChange: render }
});
let style: HTMLStyleElement | undefined;
function render() {
    if (!style) return;
    const ids = (settings.store.hidden[UserStore.getCurrentUser()?.id] ?? []).filter(id => /^\d{1,20}$/.test(id));
    const selectors = ['[id^="chat-messages-"]:has(.hc-local-block)'];
    if (settings.store.members) for (const id of ids) selectors.push('[data-list-item-id^="members-"][data-list-item-id$="___' + id + '"]');
    if (settings.store.dm && ids.length) {
        const hidden = new Set(ids);
        for (const c of ChannelStore.getSortedPrivateChannels()) if (c.type === 1 && hidden.has(c.recipients[0]))
            selectors.push('li:has(> [data-list-item-id$="___' + c.id + '"]),li:has(> div > a[href="/channels/@me/' + c.id + '"])');
    }
    style.textContent = selectors.join(",") + "{display:none!important}";
}
export function toggle(id: string) {
    const owner = UserStore.getCurrentUser()?.id;
    if (!owner || owner === id || !/^\d{1,20}$/.test(id)) return;
    const ids = settings.store.hidden[owner] ?? [];
    settings.store.hidden = { ...settings.store.hidden, [owner]: ids.includes(id) ? ids.filter(x => x !== id) : [...ids, id] };
    render();
}
function Panel() {
    const owner = useStateFromStores([UserStore], () => UserStore.getCurrentUser()?.id);
    const { hidden } = settings.use(["hidden"]);
    return <div><p>Local visibility only. Calls, mentions and notifications are unaffected.</p>
        {(hidden[owner] ?? []).map(id => <Button key={id} onClick={() => toggle(id)}>Show {UserStore.getUser(id)?.username ?? id}</Button>)}
    </div>;
}

export default definePlugin({
    name: "ClientSideBlock",
    description: "Hide selected accounts in chat, member rows and the DM sidebar on this client. Manage the list in settings.",
    authors: [{ name: "Samwich and KamiRu", id: 0n }, { name: "HexCord", id: 0n }],
    tags: ["Privacy", "Chat"],
    settings, settingsAboutComponent: Panel,
    dependencies: ["MessageAccessoriesAPI"],
    start() { style = document.createElement("style"); document.head.append(style); render(); },
    stop() { style?.remove(); style = undefined; },
    flux: { CONNECTION_OPEN: render, CHANNEL_CREATE: render, LOGOUT() { if (style) style.textContent = ""; } },
    contextMenus: { "user-context"(items, { user }) {
        const owner = UserStore.getCurrentUser()?.id;
        if (owner && user && owner !== user.id) items.push(<Menu.MenuCheckboxItem id="hc-client-block"
            checked={settings.store.hidden[owner]?.includes(user.id) ?? false} label="Hide locally"
            action={() => { if (owner === UserStore.getCurrentUser()?.id) toggle(user.id); }}/>);
    } },
    renderMessageAccessory({ message }) {
        const { hidden } = settings.use(["hidden"]);
        return message?.author && hidden[UserStore.getCurrentUser()?.id]?.includes(message.author.id) ? <span hidden className="hc-local-block"/> : null;
    }
});
