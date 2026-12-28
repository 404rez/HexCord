// HexCord adaptation of nightcord · src/nightcordplugins/antiDMAll/index.tsx
/*
 * Nightcord, a Discord client mod
 * Copyright (c) 2026 Vendicated and contributors
 * SPDX-License-Identifier: GPL-3.0-or-later
 */
import definePlugin, { OptionType } from "@utils/types";
import { definePluginSettings } from "@api/Settings";
import { Button } from "@components/Button";
import { ChannelStore, MessageStore, NavigationRouter, RelationshipStore, UserStore, useState } from "@webpack/common";
import { localFilter } from "../../prismdock/filter09";
const settings = definePluginSettings({
    all: { type: OptionType.BOOLEAN, default: false, description: "Include unknown human senders as well as bots" },
    quiet: { type: OptionType.BOOLEAN, default: true, description: "Request silent delivery for matches on this device" }
});
const recent = new Map<string,string>();
function Review() {
    const [rows, set] = useState(Array.from(recent));
    return <div>
        <Button onClick={() => set(Array.from(recent))}>Refresh flagged DMs</Button>
        <Button onClick={() => { recent.clear(); set([]); }}>Clear</Button>
        {rows.map(([id, name]) => <p key={id}><Button onClick={() => NavigationRouter.transitionTo("/channels/@me/" + id)}>Review {name}</Button></p>)}
    </div>;
}
const filter = localFilter(e => {
    const msg = e.message;
    if (e.type !== "MESSAGE_CREATE" || !msg?.author || !/https?:\/\/|discord\.gg\//i.test(msg.content ?? "")) return;
    const id = msg.author.id, room = msg.channel_id, me = UserStore.getCurrentUser()?.id;
    if (!me || id === me || !msg.author.bot && !settings.store.all || ChannelStore.getChannel(room)?.type !== 1 ||
        RelationshipStore.isFriend(id) || RelationshipStore.isBlockedOrIgnored(id)) return;
    if (MessageStore.getMessages(room)?._array?.some(row => row.author?.id === me)) return;
    recent.set(room, msg.author.username);
    if (recent.size > 40) recent.delete(recent.keys().next().value!);
    if (settings.store.quiet && !Object.isFrozen(e)) {
        e.isPushNotification = false;
        e.silent = true;
        e.message = { ...msg, flags: msg.flags | 4096 };
    }
});

export default definePlugin({
    name: "AntiDMAll",
    description: "Flag links from unfamiliar DM senders, silence local alerts and review recent matches.",
    authors: [{ name: "Nightcord", id: 0n }, { name: "HexCord", id: 0n }],
    tags: ["Utility"],
    settings,
    settingsAboutComponent: Review,
    start: filter.start,
    stop() { filter.stop(); recent.clear(); },
    flux: { LOGOUT() { recent.clear(); } }
});
