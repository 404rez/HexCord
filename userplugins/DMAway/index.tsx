// SPDX-License-Identifier: GPL-3.0-or-later
// Based on TestCord / DMAway by Sharp. Copyright 2024–2026 Vendicated and contributors.
import { definePluginSettings } from "@api/Settings";
import definePlugin, { OptionType } from "@utils/types";
import { ChatBarButton } from "@api/ChatButtons";
import { insertTextIntoChatInputBox } from "@utils/discord";
import { ChannelStore, SelectedChannelStore, UserStore, useEffect, useState } from "@webpack/common";

const settings = definePluginSettings({
    message: { type: OptionType.STRING, description: "Away response to insert into a draft.", default: "I'm away right now. I'll reply when I'm back." },
    idle: { type: OptionType.NUMBER, description: "Mark new DMs after this many minutes idle. Set 0 for manual only.", default: 10 },
    once: { type: OptionType.BOOLEAN, description: "Only suggest once per conversation until cleared.", default: true }
});
let last = 0, away = false;
const waiting = new Set<string>(), handled = new Set<string>();
const listeners = new Set<() => void>();
function publish() { listeners.forEach(fn => fn()); }
function activity() { last = Date.now(); }
function reset() {
    away = false; activity();
    waiting.clear(); handled.clear(); publish();
}
function Icon() { return <span aria-hidden="true">☾</span>; }
function Button({ id }: { id: string; }) {
    const [, refresh] = useState(0);
    useEffect(() => {
        const update = () => refresh(n => n + 1);
        listeners.add(update);
        return () => { listeners.delete(update); };
    }, []);
    return <>
        <ChatBarButton tooltip={away ? "End away session" : "Mark away for DMs"} onClick={() => {
            if (away) reset();
            else { away = true; handled.clear(); publish(); }
        }}><span style={{ color: away ? "var(--text-brand)" : undefined }}>{away ? "●" : "☾"}</span></ChatBarButton>
        {waiting.has(id) && <ChatBarButton tooltip="Insert away reply" onClick={() => {
            if (id !== SelectedChannelStore.getChannelId() || !waiting.has(id) || !settings.store.message.trim()) return;
            insertTextIntoChatInputBox(settings.store.message);
            waiting.delete(id); handled.add(id); publish();
        }}><span>↩</span></ChatBarButton>}
    </>;
}

export default definePlugin({
    name: "DMAway",
    description: "Mark yourself away locally and prepare a one-click draft for DMs received while away.",
    authors: [{ name: "Sharp", id: 0n }],
    tags: ["Chat", "Utility"],
    settings,
    dependencies: ["ChatInputButtonAPI"],
    chatBarButton: { icon: Icon, render: ({ channel, isMainChat }) => isMainChat ? <Button id={channel.id} /> : null },
    start() {
        reset();
        for (const event of ["pointerdown", "keydown", "wheel", "pointermove"]) document.addEventListener(event, activity, { passive: true });
    },
    stop() {
        for (const event of ["pointerdown", "keydown", "wheel", "pointermove"]) document.removeEventListener(event, activity);
        listeners.clear(); reset();
    },
    flux: {
        LOGOUT: reset,
        MESSAGE_CREATE({ message }) {
            const id = message?.channel_id;
            if (!id || !ChannelStore.getChannel(id)?.isDM() || message.author?.bot || message.blocked) return;
            if (message.author?.id === UserStore.getCurrentUser()?.id) {
                if (waiting.delete(id)) publish();
                return;
            }
            const { idle, once } = settings.store;
            if ((!away && !(idle > 0 && Date.now() - last >= idle * 60000)) || (once && handled.has(id))) return;
            if (waiting.size >= 100 || waiting.has(id)) return;
            waiting.add(id); publish();
        }
    }
});
