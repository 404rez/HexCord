// HexCord adaptation of Argon · src/equicordplugins/favoriteAnything/index.tsx
/*
 * Vencord, a Discord client mod
 * Copyright (c) 2026 Vendicated and contributors
 * SPDX-License-Identifier: GPL-3.0-or-later
 */
import { isPluginEnabled } from "@api/PluginManager";
import definePlugin, { OptionType } from "@utils/types";
import { definePluginSettings } from "@api/Settings";
import { Button } from "@components/Button";
import { Menu, NavigationRouter, TextInput, UserStore, useState } from "@webpack/common";
interface Star { id:string; path:string; name:string; size:number; }
const settings = definePluginSettings({ stars:{ type:OptionType.CUSTOM, default:{} as Record<string, Star[]> } });
function save(owner:string, list:Star[]) {
    if (owner === UserStore.getCurrentUser()?.id) settings.store.stars = { ...settings.store.stars, [owner]:list.slice(0,500) };
}
function Panel() {
    const owner = UserStore.getCurrentUser()?.id;
    const { stars } = settings.use(["stars"]);
    const [filter,search] = useState("");
    if (!owner) return null;
    const rows = stars[owner] ?? [];
    return <><TextInput value={filter} onChange={search} aria-label="Filter files" placeholder="Search starred files"/>
        <p>{rows.length} of 500 saved · newest first</p>
        {rows.filter(r=>r.name.toLowerCase().includes(filter.toLowerCase())).map(r=><div key={r.id}>
            <Button onClick={()=>NavigationRouter.transitionTo(r.path)}>{r.name} · {Math.ceil(r.size/1024)} KiB</Button>
            <Button onClick={()=>save(owner,rows.filter(item=>item.id!==r.id))}>Unstar</Button>
        </div>)}</>;
}

export default definePlugin({
    name: "FavoriteAnything",
    description: "Star files in message menus and search your local index by filename or file type.",
    authors: [{ name: "Davri and nin0dev", id: 0n }, { name: "HexCord", id: 0n }],
    tags: ["Media"],
    settings, settingsAboutComponent:()=>isPluginEnabled("FavoriteAnything") ? <Panel/> : <p>Enable the plugin to use these controls.</p>,
    contextMenus: { message(children, { message, channel }) {
        const owner = UserStore.getCurrentUser()?.id;
        if (!owner || !message || !channel) return;
        for (const f of message.attachments ?? []) {
            const path = "/channels/" + (channel.guild_id || "@me") + "/" + channel.id + "/" + message.id;
            const starred = settings.store.stars[owner]?.some(s=>s.id===f.id);
            children.push(<Menu.MenuItem id={"hc-star-" + f.id} label={(starred ? "Unstar " : "Star ") + f.filename}
                action={()=>{
                    const next = (settings.store.stars[owner] ?? []).filter(s=>s.id!==f.id);
                    if (!starred) next.unshift({ id:f.id, path, name:f.filename, size:f.size });
                    save(owner,next);
                }}/>);
        }
    } }
});
