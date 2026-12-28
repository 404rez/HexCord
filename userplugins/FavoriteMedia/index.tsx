/*
 * Vencord, a Discord client mod
 * Copyright (c) 2023 Vendicated and contributors
 * SPDX-License-Identifier: GPL-3.0-or-later
 */
// HexCord adaptation of TestCord FavoriteMedia by x2b.
import definePlugin from "@utils/types";
import { get, update } from "@api/DataStore";
import { copyWithToast } from "@utils/discord";
import { ChannelStore, Menu, MessageStore, NavigationRouter, showToast, UserStore } from "@webpack/common";

interface Favorite {
    id: string;
    channel: string;
    guild: string;
    message: string;
    name: string;
}

const account = () => UserStore.getCurrentUser()?.id;
const key = (id: string) => "hc-media:" + id;
let enabled = false;
let modal: HTMLDialogElement | undefined;

function close() {
    modal?.remove();
    modal = undefined;
}

async function change(owner: string, item: Favorite, remove = false) {
    if (!enabled || account() !== owner) return;
    try {
        await update<Favorite[]>(key(owner), (items = []) => {
            const remaining = items.filter(entry => entry.id !== item.id);
            return remove ? remaining : [item, ...remaining].slice(0, 500);
        });
        if (enabled && account() === owner) showToast({ text: remove ? "Removed from media favorites." : "Media saved locally." });
    } catch {
        showToast({ text: "Could not update favorite media.", variant: "critical" });
    }
}

async function open(owner: string) {
    let items: Favorite[];
    try {
        items = await get<Favorite[]>(key(owner)) ?? [];
    } catch {
        return showToast({ text: "Could not read favorite media.", variant: "critical" });
    }
    if (!enabled || account() !== owner) return;
    close();
    modal = document.body.appendChild(document.createElement("dialog"));
    modal.setAttribute("aria-label", "Favorite media");
    modal.style.cssText = "background:#191a1d;color:#eef0f4;padding:18px;border:1px solid #44474c;border-radius:12px;width:min(460px,85vw);max-height:70vh";
    const button = (label: string, click: () => void) => {
        const node = document.createElement("button");
        node.textContent = label;
        node.style.cssText = "color:inherit;cursor:pointer;padding:7px;overflow-wrap:anywhere";
        node.onclick = click;
        return node;
    };
    const list = document.createElement("div");
    const search = document.createElement("input");
    search.type = "search";
    search.placeholder = "Filter by filename";
    search.setAttribute("aria-label", search.placeholder);
    search.style.cssText = "background:#101113;color:inherit;padding:8px;width:75%";
    modal.append(search, button("Close", close), list);
    modal.oncancel = close;
    function draw() {
        list.replaceChildren();
        for (const item of items.filter(entry => entry.name.toLowerCase().includes(search.value.toLowerCase()))) {
            const row = list.appendChild(document.createElement("div"));
            row.style.cssText = "display:flex;justify-content:space-between;align-items:center";
            row.append(button(item.name, () => {
                if (account() !== owner) return close();
                const clip = MessageStore.getMessage(item.channel, item.message)?.attachments?.find(a => a.id === item.id);
                if (clip?.url && /^https:\/\/cdn\.discordapp\.com\/attachments\//.test(clip.url)) copyWithToast(clip.url);
                else NavigationRouter.transitionTo(`/channels/${item.guild}/${item.channel}/${item.message}`);
                close();
            }), button("Remove", async () => {
                await change(owner, item, true);
                if (enabled && modal) void open(owner);
            }));
        }
        if (!list.childElementCount) list.textContent = "No matching favorites";
    }
    search.oninput = draw;
    modal.prepend("Select a filename to copy its cached URL or go to its message. ");
    draw();
    modal.showModal();
    search.focus();
}

export default definePlugin({
    name: "FavoriteMedia",
    description: "Favorite individual media attachments from the message menu. Open your local collection from the same menu.",
    authors: [{ name: "x2b", id: 0n }, { name: "HexCord", id: 0n }],
    tags: ["Media","Utility"],
    contextMenus: {
        message(children, { message }) {
            const owner = account();
            if (!owner || !message) return;
            const clips = (message.attachments ?? []).filter((a: any) => /\.(gif|jpe?g|png|webp|mp4|mov|webm|mp3|wav|ogg)$/i.test(a.filename));
            children.push(<Menu.MenuItem id="hc-favorite-media" label="Favorite media">
                <Menu.MenuItem id="hc-favorite-open" label="Open collection" action={() => open(owner)} />
                {clips.map((clip: any) => <Menu.MenuItem key={clip.id} id={"hc-fav-" + clip.id} label={"Save " + clip.filename}
                    action={() => change(owner, {
                        id: clip.id, name: clip.filename, channel: message.channel_id, message: message.id,
                        guild: ChannelStore.getChannel(message.channel_id)?.guild_id || "@me"
                    })} />)}
            </Menu.MenuItem>);
        }
    },
    flux: { LOGOUT: close, CONNECTION_OPEN: close },
    start() { enabled = true; },
    stop() {
        enabled = false;
        close();
    }
});
