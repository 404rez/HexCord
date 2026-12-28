/*
 * TestCord adaptation for HexCord
 * Copyright (c) 2026 Vendicated and contributors
 * SPDX-License-Identifier: GPL-3.0-or-later
 */
import * as DataStore from "@api/DataStore";
import { definePluginSettings } from "@api/Settings";
import { Button } from "@components/Button";
import { ChannelStore, createRoot, Menu, showToast, UserStore, useState } from "@webpack/common";
import definePlugin, { OptionType } from "@utils/types";

const settings = definePluginSettings({
    perServer: { type: OptionType.BOOLEAN, description: "Use one floating note per server instead of sharing ChannelNotes", default: false }
});
interface Note { text: string; updatedAt: number; }
type Notes = Record<string, Note>;
let token = 0;
let dirty = false;
let owner: string | undefined;
let host: HTMLDivElement | undefined;
let root: ReturnType<typeof createRoot> | undefined;
function close() {
    token++;
    dirty = false;
    root?.unmount();
    root = undefined;
    host?.remove();
    host = undefined;
    owner = undefined;
}
function checkUser() {
    if (owner !== UserStore.getCurrentUser()?.id) close();
}
export function locationFor(id: string, user: string) {
    const guild = ChannelStore.getChannel(id)?.guild_id;
    const shared = !!guild && settings.store.perServer;
    return { key: (shared ? "hc-server-notes:" : "hc-notes:") + user, target: shared ? guild : id };
}
function failure() {
    showToast({ text: "Unable to access the local note.", variant: "critical" });
}
async function open(id: string) {
    if (dirty) return showToast({ text: "Save or discard the current floating note first." });
    close();
    owner = UserStore.getCurrentUser()?.id;
    if (!owner) return;
    const current = token;
    const { key, target } = locationFor(id, owner);
    try {
        const record = (await DataStore.get<Notes>(key))?.[target];
        if (current !== token) return;
        let version = record?.updatedAt;
        function Pad() {
            const [text, edit] = useState(record?.text ?? "");
            const [saved, mark] = useState(record?.text ?? "");
            const [busy, lock] = useState(false);
            const [collapsed, fold] = useState(false);
            async function save() {
                if (busy || token !== current) return;
                lock(true);
                let conflict = false;
                const updatedAt = Date.now();
                try {
                    await DataStore.update<Notes>(key, (old = {}) => {
                        if (old[target]?.updatedAt !== version) { conflict = true; return old; }
                        const next = { ...old };
                        if (text.trim()) next[target] = { text, updatedAt };
                        else delete next[target];
                        return next;
                    });
                    if (token !== current) return;
                    if (conflict) return showToast({ text: "This note changed elsewhere. Copy your edits before reopening it.", variant: "critical" });
                    version = text.trim() ? updatedAt : undefined;
                    dirty = false;
                    mark(text);
                } catch { failure(); }
                finally { lock(false); }
            }
            return <>
                <div style={{ display: "flex", alignItems: "center", gap: 6 }}>
                    <span style={{ cursor: "move", flex: 1, touchAction: "none", userSelect: "none" }}
                        onPointerDown={e => e.currentTarget.setPointerCapture(e.pointerId)}
                        onPointerMove={e => {
                            if (!host || !e.currentTarget.hasPointerCapture(e.pointerId)) return;
                            host.style.left = Math.max(0, Math.min(innerWidth - host.offsetWidth, host.offsetLeft + e.movementX)) + "px";
                            host.style.top = Math.max(0, Math.min(innerHeight - host.offsetHeight, host.offsetTop + e.movementY)) + "px";
                        }}>{target === id ? ChannelStore.getChannel(id)?.name || "DM note" : "Server note"}{text !== saved && " *"}</span>
                    <Button size="small" onClick={save} disabled={busy || text === saved}>Save</Button>
                    <Button size="small" variant="secondary" aria-label="Toggle note" onClick={() => fold(!collapsed)}>{collapsed ? "+" : "−"}</Button>
                    <Button size="small" variant="secondary" aria-label="Close note" disabled={text !== saved} onClick={close}>×</Button>
                </div>
                {!collapsed && <textarea aria-label="Floating note" rows={8} maxLength={4000} value={text} disabled={busy} onChange={e => { dirty = e.currentTarget.value !== saved; edit(e.currentTarget.value); }}
                    style={{ width: "100%", resize: "vertical", minHeight: 65, maxHeight: "55vh", padding: 8, marginTop: 6, color: "inherit", background: "var(--background-secondary)" }} />}
                {text !== saved && <Button size="small" variant="secondary" disabled={busy} onClick={() => { dirty = false; edit(saved); }}>Discard edits</Button>}
            </>;
        }
        host = document.createElement("div");
        host.style.cssText = "position:fixed;right:16px;top:15vh;width:min(330px,90vw);border:1px solid var(--border-subtle);background:var(--background-base-lowest,#171719);color:var(--text-normal);padding:10px;border-radius:8px;z-index:95";
        document.body.append(host);
        root = createRoot(host);
        root.render(<Pad />);
    } catch { failure(); }
}
function menu(children: any[], { channel, user, thread }: any) {
    const id = thread?.id ?? (user ? ChannelStore.getDMFromUserId(user.id) : channel?.id);
    if (id) children.push(<Menu.MenuItem id="hc-floating-note" label="Open floating note" action={() => open(id)} />);
}

export default definePlugin({
    name: "FloatingNotes",
    description: "Open a draggable scratchpad from channel menus. Keep a note visible while reading, with optional per-server notes.",
    authors: [{ name: "x2b", id: 0n }],
    tags: ["Utility", "Shortcuts"],
    settings,
    contextMenus: { "channel-context": menu, "gdm-context": menu, "user-context": menu, "thread-context": menu },
    start() { UserStore.addChangeListener(checkUser); },
    stop() { UserStore.removeChangeListener(checkUser); close(); }
});
