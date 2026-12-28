/*
 * Endcord, a Discord client mod
 * Copyright (c) 2026 Vendicated and contributors
 * SPDX-License-Identifier: GPL-3.0-or-later
 */
import { ChatBarButton } from "@api/ChatButtons";
import { definePluginSettings } from "@api/Settings";
import { Button } from "@components/Button";
import { HistoryIcon } from "@components/Icons";
import definePlugin, { OptionType } from "@utils/types";
import type { RenderModalProps } from "@vencord/discord-types";
import { ChannelRouter, ChannelStore, closeModal, GuildStore, Modal, openModal, ReadStateStore, SelectedChannelStore, TextInput, UserStore, useState, useStateFromStores } from "@webpack/common";

const modalKey = "hc-recent-channels";
const settings = definePluginSettings({
    limit: { type: OptionType.NUMBER, description: "Number of recent channels", default: 25, min: 2, max: 100 },
    dmOnly: { type: OptionType.BOOLEAN, description: "Start with only direct messages and group chats", default: false },
    mentions: { type: OptionType.BOOLEAN, description: "Show unread mention counts", default: true },
    shortcut: { type: OptionType.BOOLEAN, description: "Enable Alt+Shift+J", default: true }
});

let account: string | undefined;
let history: string[] = [];
const pins = new Set<string>();

function clear() {
    account = undefined;
    history = [];
    pins.clear();
}

function remember() {
    const user = UserStore.getCurrentUser()?.id;
    if (user !== account) {
        clear();
        account = user;
    }
    const id = SelectedChannelStore.getChannelId();
    if (!user || !id || !ChannelStore.getChannel(id)) return;
    history = [id, ...history.filter(item => item !== id)].slice(0, Math.min(100, Math.max(2, settings.store.limit || 25)));
}

export function recentIds() {
    return account && account === UserStore.getCurrentUser()?.id ? [...new Set([...pins, ...history])] : [];
}

function Recent(props: RenderModalProps) {
    const [query, search] = useState("");
    const [dm, filter] = useState(settings.store.dmOnly);
    const [ids, refresh] = useState(recentIds);
    const user = useStateFromStores([UserStore], () => UserStore.getCurrentUser()?.id);
    if (!account || user !== account) return null;
    const entries = ids.flatMap(id => {
        const c = ChannelStore.getChannel(id);
        if (!c || (dm && !c.isPrivate())) return [];
        const name = c.guild_id ? "#" + c.name + " · " + (GuildStore.getGuild(c.guild_id)?.name ?? "Server")
            : c.name || UserStore.getUser(c.recipients?.[0])?.username || "Direct message";
        return name.toLocaleLowerCase().includes(query.trim().toLocaleLowerCase()) ? [{ id, name }] : [];
    });
    function jump(id: string) {
        ChannelRouter.transitionToChannel(id);
        props.onClose();
    }
    return <Modal {...props} title="Recent channels" size="md">
        <TextInput autoFocus value={query} onChange={search} placeholder="Search channels and conversations" aria-label="Search recent channels"
            onKeyDown={e => { if (e.key === "Enter" && entries.length) jump(entries[0].id); }} />
        <label style={{ display: "block", margin: "12px 0", color: "var(--text-normal)" }}>
            <input type="checkbox" checked={dm} onChange={() => filter(!dm)} /> Direct messages and group chats only
        </label>
        {!entries.length && <p role="status" style={{ color: "var(--text-muted)" }}>No matching recent channels.</p>}
        {entries.map(({ id, name }) => {
            const count = settings.store.mentions && ReadStateStore.getMentionCount(id);
            return <div key={id} style={{ display: "flex", gap: 6, marginBottom: 8 }}>
                <Button variant="secondary" style={{ flex: 1, minWidth: 0 }} onClick={() => jump(id)}>
                    <span style={{ overflow: "hidden", textOverflow: "ellipsis", whiteSpace: "nowrap" }}>{name}</span>
                    {count ? " (" + count + ")" : ""}
                </Button>
                <Button variant="secondary" aria-label={(pins.has(id) ? "Unpin " : "Pin ") + name} onClick={() => {
                    if (pins.has(id)) pins.delete(id);
                    else pins.add(id);
                    refresh(recentIds());
                }}>{pins.has(id) ? "Unpin" : "Pin"}</Button>
                <Button variant="secondary" aria-label={"Remove " + name} onClick={() => {
                    pins.delete(id);
                    history = history.filter(item => item !== id);
                    refresh(recentIds());
                }}>Remove</Button>
            </div>;
        })}
    </Modal>;
}

function open() {
    openModal(props => <Recent {...props} />, { modalKey });
}

function shortcut(event: KeyboardEvent) {
    if (!settings.store.shortcut || event.repeat || event.defaultPrevented || event.isComposing || event.code !== "KeyJ"
        || !event.altKey || !event.shiftKey || event.metaKey || event.ctrlKey) return;
    event.preventDefault();
    open();
}

export default definePlugin({
    name: "RecentChannelSwitcher",
    description: "Browse channels and DMs visited this session with Alt+Shift+J or the composer history button. Pins clear when disabled.",
    authors: [{ name: "rootpoi", id: 0n }, { name: "kraethis", id: 0n }],
    tags: ["Shortcuts", "Chat", "Utility"],
    settings,
    dependencies: ["ChatInputButtonAPI"],
    chatBarButton: {
        icon: HistoryIcon,
        render: ({ isMainChat }) => isMainChat ? (
            <ChatBarButton tooltip="Recent channels" onClick={open}>
                <HistoryIcon width={20} height={20} />
            </ChatBarButton>
        ) : null
    },
    toolboxActions: { "Recent channels": open },
    start() {
        remember();
        SelectedChannelStore.addChangeListener(remember);
        window.addEventListener("keydown", shortcut);
    },
    stop() {
        window.removeEventListener("keydown", shortcut);
        SelectedChannelStore.removeChangeListener(remember);
        clear();
        closeModal(modalKey);
    }
});
