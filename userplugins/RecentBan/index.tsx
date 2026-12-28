// HexCord port of TestCord / src/testcordplugins/recentBan/index.tsx
/*
 * Vencord, a Discord client mod
 * Copyright (c) 2026 Vendicated and contributors
 * SPDX-License-Identifier: GPL-3.0-or-later
 */
import definePlugin, { OptionType } from "@utils/types";
import { definePluginSettings } from "@api/Settings";
import { Button } from "@components/Button";
import { insertTextIntoChatInputBox } from "@utils/discord";
import { ChannelStore, GuildStore, Menu, Modal, RelationshipStore, SelectedChannelStore, UserStore, VoiceStateStore, closeModal, openModal, showToast, useState } from "@webpack/common";

const key = "hc-review-arrivals";
const settings = definePluginSettings({
    minutes: { type: OptionType.NUMBER, default: 10, description: "Remember join events for 1–30 minutes" },
    prefix: { type: OptionType.STRING, default: "!", description: "Voice moderation bot prefix" }
});
let room = "";
const arrivals = new Map<string, number>();
function clear() { room = ""; arrivals.clear(); closeModal(key); }
function owned() {
    const id = SelectedChannelStore.getVoiceChannelId();
    const c = id && ChannelStore.getChannel(id);
    return c && c.guild_id && GuildStore.getGuild(c.guild_id)?.ownerId === UserStore.getCurrentUser()?.id ? c : undefined;
}
export function candidates() {
    if (!room || owned()?.id !== room) return [];
    const cutoff = Date.now() - Math.max(1, Math.min(30, settings.store.minutes || 10)) * 60000;
    return [...arrivals].reverse().filter(([id, time]) =>
        time >= cutoff && !RelationshipStore.isFriend(id) && VoiceStateStore.getVoiceStateForUser(id)?.channelId === room);
}
function Review() {
    const [rows, set] = useState(candidates);
    const from = room;
    function draft(action: "kick" | "ban", id: string, time: number) {
        const channel = ChannelStore.getChannel(SelectedChannelStore.getChannelId());
        const prefix = settings.store.prefix;
        if (room !== from || !/^[!$?.-]{1,3}$/.test(prefix) || !channel?.guild_id || channel.guild_id !== owned()?.guild_id ||
            !candidates().some(([u,t]) => u === id && t === time))
            return showToast({ text: "Check the bot prefix, participant and current text channel." });
        closeModal(key);
        insertTextIntoChatInputBox(prefix + "voice-" + action + " " + id);
    }
    return <div>
        <p>Choose the bot's text channel in this server first. Only the draft is inserted. Friends are skipped.</p>
        <Button onClick={() => set(candidates())}>Refresh arrivals</Button>
        {!rows.length && <p>No recent arrivals in your room.</p>}
        {rows.map(([id,time]) => <div key={id}>
            <p>{UserStore.getUser(id)?.username || id} · {new Date(time).toLocaleTimeString()}</p>
            <Button variant="secondary" onClick={() => draft("kick",id,time)}>Draft kick</Button>
            <Button variant="secondary" onClick={() => draft("ban",id,time)}>Draft ban</Button>
        </div>)}
    </div>;
}
function open() {
    if (!owned()) return showToast({ text: "Join voice in a server you own first." });
    openModal(props => <Modal {...props} title="Voice arrivals"><Review/></Modal>, { modalKey: key });
}

export default definePlugin({
    name: "RecentBan",
    description: "Review recent voice arrivals in your own server and prepare a voice bot kick or ban draft for one participant.",
    authors: [{ name: "dot", id: 0n }, { name: "HexCord", id: 0n }],
    tags: ["Voice", "Servers"],
    settings, toolboxActions: { "Review voice arrivals": open },
    contextMenus: { "channel-context"(items, { channel }) {
        if (channel && channel.id === owned()?.id) items.push(<Menu.MenuItem id={key} label="Review recent arrivals" action={open}/>);
    } },
    flux: {
        LOGOUT: clear,
        VOICE_CHANNEL_SELECT({ channelId }) { if (room && room !== channelId) clear(); },
        VOICE_STATE_UPDATES({ voiceStates }) {
            const here = owned();
            if (!here) { if (room) clear(); return; }
            if (room !== here.id) { arrivals.clear(); room = here.id; }
            for (const v of voiceStates ?? []) {
                if (!v.userId || v.userId === UserStore.getCurrentUser()?.id || v.channelId === v.oldChannelId) continue;
                if (v.oldChannelId === room) arrivals.delete(v.userId);
                if (v.channelId === room && !RelationshipStore.isFriend(v.userId)) arrivals.set(v.userId, Date.now());
            }
        }
    },
    stop: clear
});
