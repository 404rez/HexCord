/*
 * Vencord, a Discord client mod
 * Copyright (c) 2026 Vendicated and contributors
 * SPDX-License-Identifier: GPL-3.0-or-later
 */
// HexCord adaptation of TestCord HyprTiles.
import definePlugin, { OptionType } from "@utils/types";
import { ChannelStore, closeModal, Menu, MessageStore, Modal, NavigationRouter, openModal, PermissionsBits, PermissionStore, RelationshipStore, StreamerModeStore, UserStore, useStateFromStores, showToast } from "@webpack/common";
import { definePluginSettings } from "@api/Settings";
import { Button } from "@components/Button";
import type { RenderModalProps } from "@vencord/discord-types";
const key = "hc-hypr-tiles";
const settings = definePluginSettings({
    active: { type: OptionType.CUSTOM, default: 0 },
    autoLayout: { type: OptionType.BOOLEAN, default: false, description: "Fit workspace columns to available width" },
    columns: { type: OptionType.SLIDER, markers: [1, 2, 3, 4], stickToMarkers: true, default: 2, description: "Columns per workspace" },
    boards: { type: OptionType.CUSTOM, default: {} as Record<string, string[]> }
});
function board(index = settings.store.active) {
    return UserStore.getCurrentUser()?.id + "-" + index;
}
function readable(id: string) {
    const c = ChannelStore.getChannel(id);
    return c && !c.isNSFW() && (!c.guild_id || PermissionStore.can(PermissionsBits.VIEW_CHANNEL, c)
        && PermissionStore.can(PermissionsBits.READ_MESSAGE_HISTORY, c)) ? c : null;
}
function toggle(id: string) {
    const { boards } = settings.store, ids = boards[board()] ?? [];
    if (!ids.includes(id) && ids.length >= 4) return showToast({ text: "Remove a tile or switch to another workspace" });
    settings.store.boards = { ...boards, [board()]: ids.includes(id) ? ids.filter(c => c !== id) : [...ids, id] };
}
function Tile({ id }: { id: string; }) {
    const channel = useStateFromStores([ChannelStore, PermissionStore], () => readable(id), [id]);
    const messages = useStateFromStores([MessageStore, RelationshipStore], () => !channel ? [] :
        (MessageStore.getMessages(id)?._array ?? []).slice(-15).reverse().filter(m => m.author &&
            !RelationshipStore.isBlocked(m.author.id) && !RelationshipStore.isIgnored?.(m.author.id)), [id, channel]);
    return <section style={{ padding: 10, border: "1px solid var(--border-subtle)", borderRadius: 8, minWidth: 0, overflow: "auto" }}>
        <header style={{ display: "flex", justifyContent: "space-between", alignItems: "center" }}>
            <strong>{channel ? channel.name || "DM" : "Unavailable"}</strong>
            <Button variant="secondary" onClick={() => toggle(id)}>Unpin</Button>
        </header>
        {channel && !messages.length && <p>No cached messages</p>}
        {channel && messages.map(m => <button key={m.id} style={{ display: "block", width: "100%", textAlign: "left", overflowWrap: "anywhere",
            padding: "8px 0", color: "var(--text-normal)", background: "transparent" }} onClick={() => {
            if (!readable(id)) return;
            closeModal(key);
            NavigationRouter.transitionTo("/channels/" + (channel.guild_id || "@me") + "/" + id + "/" + m.id);
        }}><strong>{m.author.username}</strong> · {m.content?.includes("||") ? "[Spoiler]" : m.content || "[Media]"}</button>)}
    </section>;
}
function Workspace({ props, owner }: { props: RenderModalProps; owner: string; }) {
    const { active, columns, boards, autoLayout } = settings.use(["active", "columns", "boards", "autoLayout"]);
    const hidden = useStateFromStores([UserStore, StreamerModeStore], () => owner !== UserStore.getCurrentUser()?.id || StreamerModeStore.enabled);
    const ids = boards[board(active)] ?? [];
    return <Modal {...props} title="Tiled workspaces" size="lg">
        <div style={{ display: "flex", gap: 8, marginBottom: 8 }}>
            {[0, 1, 2].map(i => <Button key={i} variant={i === active ? "primary" : "secondary"}
                onClick={() => { settings.store.active = i; }}>Workspace {i + 1}</Button>)}
        </div>
        {hidden ? <p>Workspace hidden</p> : !ids.length ? <p>Right-click a channel or group DM to pin a tile.</p> :
            <div style={{ display: "grid", gap: 12, height: "55vh", gridTemplateColumns: autoLayout ? "repeat(auto-fit,minmax(min(100%,260px),1fr))" : "repeat(" + Math.min(columns, ids.length) + ",minmax(0,1fr))",
                gridAutoRows: "minmax(0,1fr)" }}>
                {ids.map(id => <Tile key={id} id={id}/>)}
            </div>}
    </Modal>;
}
function open() {
    const owner = UserStore.getCurrentUser()?.id;
    if (owner) openModal(props => <Workspace props={props} owner={owner}/>, { modalKey: key });
}
function menu(items: any[], { channel }: any) {
    if (!channel || ![0, 1, 3, 5, 10, 11, 12].includes(channel.type) || !readable(channel.id)) return;
    const pinned = settings.store.boards[board()]?.includes(channel.id);
    items.push(<Menu.MenuItem id="hc-tiles-pin" label={(pinned ? "Unpin from" : "Pin to") + " workspace " + (settings.store.active + 1)}
        action={() => toggle(channel.id)}/>, <Menu.MenuItem id="hc-tiles-open" label="Open tiled workspaces" action={open}/>);
}

export default definePlugin({
    name: "HyprTiles",
    description: "Pin up to four accessible chat tiles per workspace from channel menus. Read recent cached messages and jump to a conversation.",
    authors: [{ name: "benjii", id: 0n }, { name: "HexCord", id: 0n }],
    tags: ["Appearance"],
    settings,
    contextMenus: { "channel-context": menu, "gdm-context": menu, "user-context": menu },
    toolboxActions: { "Open tiled workspaces": open, "Toggle tiled auto layout": () => { settings.store.autoLayout = !settings.store.autoLayout; } },
    stop() { closeModal(key); }
});
