// HexCord port of TestCord / src/testcordplugins/eventLogs/index.tsx
/*
 * Vencord, a Discord client mod
 * Copyright (c) 2026 Vendicated and contributors
 * SPDX-License-Identifier: GPL-3.0-or-later
 */
import definePlugin, { OptionType } from "@utils/types";
import { definePluginSettings } from "@api/Settings";
import { Button } from "@components/Button";
import { ChannelStore, Modal, React, TextInput, UserStore, closeModal, openModal, useState } from "@webpack/common";

const key = "hc-event-log";
const settings = definePluginSettings({
    limit: { type: OptionType.NUMBER, default: 150, description: "Maximum entries, 10–500" },
    messages: { type: OptionType.BOOLEAN, default: false, description: "Include your edits and deletions when authorship is known" },
    voice: { type: OptionType.BOOLEAN, default: true, description: "Include your voice moves" }
});
interface Entry { when: number; text: string; }
let rows: Entry[] = [];
const listeners = new Set<() => void>();
function subscribe(fn: () => void) { listeners.add(fn); return () => { listeners.delete(fn); }; }
function set(next: Entry[]) { rows = next; listeners.forEach(fn => fn()); }
function clear() { set([]); }
export function append(text: string) {
    set([{ when: Date.now(), text }, ...rows].slice(0, Math.min(500, Math.max(10, settings.store.limit || 150))));
}
function Viewer() {
    const all = React.useSyncExternalStore(subscribe, () => rows);
    const [q, search] = useState("");
    return <div>
        <TextInput label="Search session events" value={q} onChange={search}/>
        <Button variant="secondary" onClick={clear}>Clear session</Button>
        {all.filter(r => r.text.toLowerCase().includes(q.toLowerCase())).map((r, i) =>
            <p key={i} style={{ paddingBlock: 5 }}>{new Date(r.when).toLocaleTimeString()} · {r.text}</p>)}
    </div>;
}
function open() { openModal(props => <Modal {...props} title="Session events"><Viewer/></Modal>, { modalKey: key }); }

export default definePlugin({
    name: "EventLogs",
    description: "Review a searchable session log of your friend, server, voice and own message changes without saving message content.",
    authors: [{ name: "Nightcord and x2b", id: 0n }, { name: "HexCord", id: 0n }],
    tags: ["Utility"],
    settings,
    toolboxActions: { "Review session events": open },
    flux: {
        LOGOUT: clear,
        RELATIONSHIP_ADD({ relationship }) { if (relationship?.type === 1) append("Friend added · " + (relationship.user?.username ?? relationship.id)); },
        RELATIONSHIP_REMOVE({ relationship }) { if (relationship?.id) append("Relationship removed · " + (UserStore.getUser(relationship.id)?.username ?? relationship.id)); },
        GUILD_CREATE({ guild, isNewGuild }) { if (isNewGuild && guild) append("Joined server · " + guild.name); },
        GUILD_DELETE({ guild }) { if (guild && !guild.unavailable) append("Left server · " + (guild.name ?? guild.id)); },
        VOICE_STATE_UPDATES({ voiceStates }) {
            if (!settings.store.voice) return;
            for (const v of voiceStates ?? []) if (v.userId === UserStore.getCurrentUser()?.id && v.channelId !== v.oldChannelId)
                append(v.channelId ? "Joined voice · " + (ChannelStore.getChannel(v.channelId)?.name || "Call") : "Left voice");
        },
        MESSAGE_UPDATE({ message }) {
            if (settings.store.messages && message?.edited_timestamp && message.author?.id === UserStore.getCurrentUser()?.id)
                append("Edited my message · " + message.id);
        },
        MESSAGE_DELETE({ message }) {
            if (settings.store.messages && message?.author?.id && message.author.id === UserStore.getCurrentUser()?.id)
                append("Deleted my message · " + message.id);
        }
    },
    stop() { clear(); closeModal(key); }
});
