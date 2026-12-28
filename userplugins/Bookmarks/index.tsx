/*
 * Endcord, a Discord client mod
 * Copyright (c) 2026 Vendicated and contributors
 * SPDX-License-Identifier: GPL-3.0-or-later
 */
import * as DataStore from "@api/DataStore";
import { Button } from "@components/Button";
import { StarOutlined } from "@components/Icons";
import definePlugin from "@utils/types";
import type { Message, RenderModalProps } from "@vencord/discord-types";
import { ChannelStore, closeModal, GuildStore, Menu, Modal, NavigationRouter, openModal, showToast, TextInput, UserStore, useState, useStateFromStores } from "@webpack/common";

interface Bookmark {
    id: string;
    channel: string;
    guild: string;
    author: string;
    text: string;
    saved: number;
}

const modalKey = "hc-bookmarks";
let generation = 0;
const account = () => UserStore.getCurrentUser()?.id;

async function modify(id: string, message?: Message) {
    const owner = account();
    if (!owner) return false;
    const token = generation;
    try {
        await DataStore.update<Bookmark[]>("hc-bookmarks:" + owner, (old = []) => {
            const remaining = old.filter(b => b.id !== id);
            if (message) remaining.unshift({
                id, channel: message.channel_id, guild: ChannelStore.getChannel(message.channel_id)?.guild_id || "@me",
                author: message.author.username, text: message.content?.slice(0, 140) ?? "", saved: Date.now()
            });
            return remaining;
        });
        if (token !== generation || owner !== account()) return false;
        showToast({ text: message ? "Bookmark saved locally." : "Bookmark removed." });
        return true;
    } catch {
        if (token === generation) showToast({ text: "Could not update bookmarks.", variant: "critical" });
        return false;
    }
}

export function searchBookmarks(items: Bookmark[], query: string) {
    const term = query.trim().toLocaleLowerCase();
    return items.filter(b => [b.author, b.text, ChannelStore.getChannel(b.channel)?.name,
        b.guild === "@me" ? "Direct messages" : GuildStore.getGuild(b.guild)?.name]
        .some(value => value?.toLocaleLowerCase().includes(term)));
}

function Panel({ props, items, owner }: { props: RenderModalProps; items: Bookmark[]; owner: string; }) {
    const [list, setList] = useState(items);
    const [query, search] = useState("");
    // MessageBookmarks (Esharq, LOSTSTR and NRaymond). Keep hidden previews out of the DOM.
    const [privacy, hide] = useState(false);
    const [revealed, reveal] = useState("");
    const current = useStateFromStores([UserStore], account);
    if (owner !== current) return null;
    const visible = searchBookmarks(list, query);
    return <Modal {...props} title="Bookmarks" size="md">
        <TextInput autoFocus aria-label="Search bookmarks" placeholder="Search text, author, channel or server" value={query} onChange={search} />
        <p role="status" style={{ color: "var(--text-muted)", margin: "8px 0" }}>{visible.length} of {list.length} saved on this device</p>
        <label><input type="checkbox" checked={privacy} onChange={e => { hide(e.currentTarget.checked); reveal(""); }}/> Hide saved previews</label>
        {visible.map(b => <article key={b.id} style={{ color: "var(--text-normal)", marginBottom: 16 }}>
            {privacy && <Button size="small" variant="secondary" onClick={() => reveal(revealed === b.id ? "" : b.id)}>
                {revealed === b.id ? "Hide preview" : "Reveal preview"}</Button>}
            {(!privacy || revealed === b.id) && <div><strong>{b.author}</strong> · {ChannelStore.getChannel(b.channel)?.name || "Conversation"} · {new Date(b.saved).toLocaleDateString()}
            <p style={{ overflowWrap: "anywhere", whiteSpace: "pre-wrap", margin: "6px 0" }}>{b.text || "Media or attachment"}</p></div>}
            <div style={{ display: "flex", gap: 8 }}>
                <Button size="small" onClick={() => {
                    NavigationRouter.transitionTo("/channels/" + b.guild + "/" + b.channel + "/" + b.id);
                    props.onClose();
                }}>Jump</Button>
                <Button size="small" variant="secondary" onClick={async () => {
                    if (await modify(b.id)) setList(prev => prev.filter(row => row.id !== b.id));
                }}>Remove</Button>
            </div>
        </article>)}
    </Modal>;
}

async function open() {
    const owner = account();
    const token = generation;
    if (!owner) return;
    try {
        const items = await DataStore.get<Bookmark[]>("hc-bookmarks:" + owner) ?? [];
        if (owner === account() && token === generation)
            openModal(props => <Panel {...{ props, items, owner }} />, { modalKey });
    } catch {
        if (token === generation) showToast({ text: "Could not read bookmarks.", variant: "critical" });
    }
}

export default definePlugin({
    name: "Bookmarks",
    description: "Save a message's author and 140-character preview locally. Right-click a message to browse and remove bookmarks.",
    authors: [{ name: "rootpoi", id: 0n }, { name: "kraethis", id: 0n }, { name: "ewlle", id: 0n }],
    tags: ["Chat", "Utility"],
    dependencies: ["MessagePopoverAPI"],
    messagePopoverButton: {
        icon: StarOutlined,
        render: message => ({
            icon: StarOutlined, label: "Save bookmark", onClick: () => modify(message.id, message)
        })
    },
    contextMenus: {
        message(children, { message }) {
            if (!message?.id) return;
            children.push(
                <Menu.MenuItem id="hc-bookmark-save" label="Save bookmark" action={() => modify(message.id, message)} />,
                <Menu.MenuItem id="hc-bookmark-browse" label="Browse bookmarks" action={open} />
            );
        }
    },
    toolboxActions: { "Browse bookmarks": open },
    stop() { generation++; closeModal(modalKey); }
});
