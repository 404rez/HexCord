/*
 * Equicord adaptation for HexCord
 * Copyright (c) 2024 Vendicated and contributors
 * SPDX-License-Identifier: GPL-3.0-or-later
 */
import { Button } from "@components/Button";
import { ChannelRouter, ChannelStore, createRoot, GuildStore, Menu, SelectedChannelStore, UserStore } from "@webpack/common";
import definePlugin from "@utils/types";

let ids: string[] = [];
let owner: string | undefined;
let holder: HTMLDivElement | undefined;
let root: ReturnType<typeof createRoot> | undefined;
export function reorder(items: string[], id: string, delta: number) {
    const next = [...items];
    const index = next.indexOf(id);
    if (index >= 0 && next[index + delta]) {
        [next[index], next[index + delta]] = [next[index + delta], next[index]];
    }
    return next;
}
function clear() {
    ids = [];
    owner = undefined;
    root?.unmount();
    root = undefined;
    holder?.remove();
    holder = undefined;
}
function refresh() {
    if (!ids.length || owner !== UserStore.getCurrentUser()?.id) return clear();
    if (!holder) {
        holder = document.createElement("div");
        holder.style.cssText = "position:fixed;bottom:12px;left:8px;max-width:min(86vw,670px);padding:6px;display:flex;gap:6px;overflow-x:auto;background:var(--background-base-lowest,#171719);border:1px solid var(--border-subtle);border-radius:8px;z-index:90";
        holder.setAttribute("role", "navigation");
        holder.setAttribute("aria-label", "Channel tabs");
        document.body.append(holder);
        root = createRoot(holder);
    }
    root?.render(<>{ids.map(id => {
        const c = ChannelStore.getChannel(id);
        const title = c?.name || UserStore.getUser(c?.recipients?.[0])?.username || "Conversation";
        const selected = id === SelectedChannelStore.getChannelId();
        return <div key={id} style={{ display: "flex", gap: 2 }}>
            <Button variant={selected ? "primary" : "secondary"} size="small" aria-current={selected ? "page" : undefined}
                title={(GuildStore.getGuild(c?.guild_id)?.name ?? "DM") + " · Alt + arrows to reorder"}
                disabled={!c} onClick={() => ChannelRouter.transitionToChannel(id)}
                onKeyDown={e => {
                    if (e.altKey && ["ArrowLeft", "ArrowRight"].includes(e.key)) {
                        e.preventDefault();
                        e.stopPropagation();
                        ids = reorder(ids, id, e.key === "ArrowLeft" ? -1 : 1);
                        refresh();
                    }
                }}>{title}</Button>
            <Button variant="secondary" size="small" aria-label={"Close " + title} onClick={() => {
                ids = ids.filter(other => other !== id);
                refresh();
            }}>×</Button>
        </div>;
    })}</>);
}
function menu(children: any[], { channel, thread, user }: any) {
    const id = thread?.id ?? (user ? ChannelStore.getDMFromUserId(user.id) : channel?.id);
    if (!id || channel?.type === 4) return;
    children.push(<Menu.MenuItem id="hc-open-tab" label="Open in channel tab" action={() => {
        const account = UserStore.getCurrentUser()?.id;
        if (!account) return;
        if (owner !== account) clear();
        owner = account;
        if (!ids.includes(id)) ids.push(id);
        refresh();
        ChannelRouter.transitionToChannel(id);
    }} />);
}
function checkUser() {
    if (owner && owner !== UserStore.getCurrentUser()?.id) clear();
}

export default definePlugin({
    name: "ChannelTabs",
    description: "Right-click a channel to open a session tab. Switch, reorder and close tabs from the floating strip.",
    authors: [{ name: "TheSun", id: 0n }, { name: "TheKodeToad", id: 0n }, { name: "keifufu", id: 0n }, { name: "Nickyux", id: 0n }, { name: "DiabeloDEV", id: 0n }, { name: "justjxke", id: 0n }, { name: "keircn", id: 0n }],
    tags: ["Utility", "Shortcuts"],
    contextMenus: { "channel-context": menu, "thread-context": menu, "gdm-context": menu, "user-context": menu },
    toolboxActions: { "Close channel tabs": clear },
    start() {
        SelectedChannelStore.addChangeListener(refresh);
        UserStore.addChangeListener(checkUser);
    },
    stop() {
        SelectedChannelStore.removeChangeListener(refresh);
        UserStore.removeChangeListener(checkUser);
        clear();
    }
});
