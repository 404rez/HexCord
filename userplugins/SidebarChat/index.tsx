/*
 * Equicord adaptation for HexCord
 * Copyright (c) 2024 Vendicated and contributors
 * SPDX-License-Identifier: GPL-3.0-or-later
 */
import { Button } from "@components/Button";
import { ChannelStore, createRoot, Menu, MessageStore, NavigationRouter, PermissionsBits, PermissionStore, RelationshipStore, UserStore, useStateFromStores } from "@webpack/common";
import definePlugin from "@utils/types";

let holder: HTMLElement | undefined;
let root: ReturnType<typeof createRoot> | undefined;
function close() {
    root?.unmount();
    holder?.remove();
    holder = root = undefined;
}
export function readable(id: string) {
    const channel = ChannelStore.getChannel(id);
    return !!channel && (!channel.guild_id || (!channel.isNSFW() && PermissionStore.can(PermissionsBits.VIEW_CHANNEL, channel)
        && PermissionStore.can(PermissionsBits.READ_MESSAGE_HISTORY, channel)));
}
export function recent(id: string) {
    if (!readable(id)) return [];
    return (MessageStore.getMessages(id)?._array ?? []).slice(-40).reverse()
        .filter(m => m.author && !RelationshipStore.isBlocked(m.author.id) && !RelationshipStore.isIgnored?.(m.author.id))
        .map(m => ({ id: m.id, author: m.author.username, text: m.content.includes("||") ? "[Spoiler]" : m.content || "[Media or system message]" }));
}
function Panel({ id, owner }: { id: string; owner: string; }) {
    const current = useStateFromStores([UserStore], () => UserStore.getCurrentUser()?.id);
    const channel = useStateFromStores([ChannelStore, PermissionStore], () => current === owner && readable(id) ? ChannelStore.getChannel(id) : null, [id, current]);
    const messages = useStateFromStores([MessageStore, RelationshipStore], () => channel ? recent(id) : [], [channel, id]);
    return <div style={{ background: "var(--background-base-lowest, #17181b)", color: "var(--text-normal)", padding: 14, borderRadius: 10, border: "1px solid var(--border-subtle)", overflowWrap: "anywhere" }}>
        <header style={{ display: "flex", justifyContent: "space-between", alignItems: "center" }}>
            <strong>{channel?.name || "Side chat"}</strong><Button onClick={close}>Close</Button>
        </header>
        <div style={{ maxHeight: "60vh", overflowY: "auto", marginTop: 10 }}>
            {!messages.length && <p>No cached messages available.</p>}
            {channel && messages.map(m => <button key={m.id} style={{ textAlign: "left", display: "block", width: "100%", padding: 6, color: "inherit", background: "transparent", cursor: "pointer", whiteSpace: "pre-wrap" }}
                title="Jump to message" onClick={() => NavigationRouter.transitionTo("/channels/" + (channel.guild_id || "@me") + "/" + id + "/" + m.id)}>
                <strong>{m.author}</strong>{" · "}{m.text}
            </button>)}
        </div>
    </div>;
}
function menu(children: any[], { channel }: any) {
    if (!channel || ![0, 1, 3, 5, 10, 11, 12].includes(channel.type) || !readable(channel.id)) return;
    children.push(<Menu.MenuItem id="hc-side-chat" label="Read in side chat" action={() => {
        close();
        holder = document.createElement("aside");
        holder.style.cssText = "position:fixed;right:12px;top:66px;z-index:101;width:min(330px,90vw);";
        document.body.append(holder);
        root = createRoot(holder);
        root.render(<Panel id={channel.id} owner={UserStore.getCurrentUser().id} />);
    }} />);
}

export default definePlugin({
    name: "SidebarChat",
    description: "Read cached messages from a second channel or DM alongside the current chat.",
    authors: [{ name: "Joona", id: 0n }, { name: "justjxke", id: 0n }],
    tags: ["Utility", "Servers"],
    contextMenus: { "channel-context": menu, "user-context": menu, "gdm-context": menu },
    stop: close
});
