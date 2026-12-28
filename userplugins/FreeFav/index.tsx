/*
 * Vencord, a Discord client mod
 * Copyright (c) 2026 TheRealMagyar and contributors
 * SPDX-License-Identifier: GPL-3.0-or-later
 */
// Adapted from TestCord FreeFav by TheRealMagyar. Independent local channel list.
import { get, update } from "@api/DataStore";
import { Button } from "@components/Button";
import definePlugin from "@utils/types";
import { ChannelRouter, ChannelStore, closeModal, GuildStore, Menu, Modal, openModal, SelectedChannelStore, showToast, TextInput, UserStore, useState } from "@webpack/common";

type Favorite = { id: string; nickname: string; folder: string; };
const key = "hc-freefav-panel";
let enabled = false;
let serial = 0;
function close() { serial++; closeModal(key); }

export function edit(rows: Favorite[], item: Favorite, action: "save" | "up" | "down" | "remove") {
    const next = rows.slice();
    const index = next.findIndex(r => r.id === item.id);
    if (action === "save") {
        if (index === -1 && next.length >= 500) throw Error("Limit reached");
        next[index < 0 ? next.length : index] = { id:item.id, nickname:item.nickname.trim().slice(0,60), folder:item.folder.trim().slice(0,40) };
    } else if (index >= 0) {
        if (action === "remove") next.splice(index,1);
        else {
            const j = index + (action === "up" ? -1 : 1);
            if (next[j]) [next[index],next[j]] = [next[j],next[index]];
        }
    }
    return next;
}
function title(id: string) {
    const c = ChannelStore.getChannel(id);
    if (!c) return "Unavailable";
    return (GuildStore.getGuild(c.guild_id)?.name ?? "DM") + " / " +
        (c.name || UserStore.getUser(c.recipients?.[0])?.username || "Conversation");
}
function List({ initial, channel, valid, storage }: {
    initial: Favorite[]; channel?: string; valid: () => boolean; storage: string;
}) {
    const [rows, setRows] = useState(initial);
    const [item, select] = useState<Favorite | undefined>(channel ? initial.find(r=>r.id===channel) ?? { id:channel, nickname:"", folder:"" } : undefined);
    const [query, search] = useState("");
    const [busy, lock] = useState(false);
    async function change(row: Favorite, action: Parameters<typeof edit>[2]) {
        if (!valid() || busy) return;
        lock(true);
        try {
            await update<Favorite[]>(storage, (old = []) => valid() ? edit(old,row,action) : old);
            const result = await get<Favorite[]>(storage);
            if (valid()) { setRows(result ?? []); select(undefined); }
        } catch { showToast({text:"Could not update favorites. The local maximum is 500.",variant:"critical"}); }
        finally { if (valid()) lock(false); }
    }
    return <>
        {item && <div style={{display:"grid",gap:8,marginBottom:16}}>
            <strong>{title(item.id)}</strong>
            <TextInput aria-label="Local channel nickname" placeholder="Nickname" maxLength={60} value={item.nickname} onChange={nickname=>select({...item,nickname})}/>
            <TextInput aria-label="Favorite folder" placeholder="Folder" maxLength={40} value={item.folder} onChange={folder=>select({...item,folder})}/>
            <Button disabled={busy} onClick={()=>change(item,"save")}>Save locally</Button>
        </div>}
        <TextInput aria-label="Search local channels" placeholder="Channel, nickname, server or folder" value={query} onChange={search}/>
        <p>{rows.length} saved · Right-click a channel to add it.</p>
        {rows.map((r,i)=>{
            const label=title(r.id);
            if (![r.nickname,r.folder,label].join(" ").toLowerCase().includes(query.toLowerCase())) return null;
            return <div key={r.id} style={{marginBlock:10,overflowWrap:"anywhere"}}>
                <p>{r.folder && r.folder+" / "}{r.nickname && r.nickname+" · "}{label}</p>
                <div style={{display:"flex",gap:5,flexWrap:"wrap"}}>
                    <Button size="small" disabled={!ChannelStore.getChannel(r.id)} onClick={()=>{
                        if (valid() && ChannelStore.getChannel(r.id)) { close(); ChannelRouter.transitionToChannel(r.id); }
                    }}>Open</Button>
                    <Button size="small" disabled={busy} onClick={()=>select(r)}>Edit</Button>
                    <Button size="small" disabled={busy||i===0} onClick={()=>change(r,"up")}>Up</Button>
                    <Button size="small" disabled={busy||i===rows.length-1} onClick={()=>change(r,"down")}>Down</Button>
                    <Button size="small" variant="secondary" disabled={busy} onClick={()=>change(r,"remove")}>Remove</Button>
                </div>
            </div>;
        })}
    </>;
}
async function open(channel?: string) {
    const owner = UserStore.getCurrentUser()?.id;
    if (!enabled || !owner) return;
    close();
    const token = serial;
    const valid = () => enabled && token === serial && UserStore.getCurrentUser()?.id === owner;
    const storage = "hc-freefav:"+owner;
    try {
        const initial = await get<Favorite[]>(storage) ?? [];
        if (valid()) openModal(props=><Modal {...props} title="Local channel favorites" size="md">
            <List {...{initial,channel,valid,storage}}/>
        </Modal>, { modalKey:key });
    } catch { showToast({text:"Could not open local favorites.",variant:"critical"}); }
}
function menu(children:any[], { channel, thread, user }:any) {
    const id=thread?.id ?? (user ? ChannelStore.getDMFromUserId(user.id) : channel?.id);
    if (!id || channel?.type===4) return;
    children.push(<Menu.MenuItem id="hc-freefav" label="Local channel favorites" action={()=>open(id)}/>);
}
export default definePlugin({
    name: "FreeFav",
    description: "Keep a personal, ordered list of channel and DM shortcuts with nicknames and searchable folders on this device.",
    authors: [{name:"TheRealMagyar",id:462651633709613056n},{name:"HexCord",id:0n}],
    tags:["Utility"],
    start(){ enabled=true; },
    stop(){ enabled=false; close(); },
    flux:{LOGOUT:close,CONNECTION_OPEN:close},
    contextMenus:{"channel-context":menu,"thread-context":menu,"gdm-context":menu,"user-context":menu},
    toolboxActions:{"Local channel favorites":()=>open(),"Favorite current channel":()=>open(SelectedChannelStore.getChannelId())},
    settingsAboutComponent:()=>enabled ? <Button onClick={()=>open()}>Local channel favorites</Button> : <p>Enable FreeFav to use local favorites.</p>
});
