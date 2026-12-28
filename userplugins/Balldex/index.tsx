// HexCord port of TestCord / src/testcordplugins/Balldex/index.tsx
/*
 * Vencord, a Discord client mod
 * Copyright (c) 2026 Vendicated and contributors
 * SPDX-License-Identifier: GPL-3.0-or-later
 */
import definePlugin, { OptionType } from "@utils/types";
import { definePluginSettings } from "@api/Settings";
import { Button } from "@components/Button";
import { insertTextIntoChatInputBox } from "@utils/discord";
import { showNotification } from "@api/Notifications";
import { ChannelStore, Menu, Modal, NavigationRouter, PermissionStore, PermissionsBits, PresenceStore, SelectedChannelStore, StreamerModeStore, UserStore, closeModal, openModal } from "@webpack/common";

const key = "hc-balldex";
const settings = definePluginSettings({
    bot: { type: OptionType.STRING, default: "999736048596816014", description: "Ballsdex or compatible bot ID" },
    alerts: { type: OptionType.BOOLEAN, default: true, description: "Alert on new spawns in the open channel" },
    quick: { type: OptionType.BOOLEAN, default: true, description: "Show command shortcuts in the composer menu" }
});
type Entry = { channel: string; guild: string; id: string; name: string; };
const recent: Entry[] = [];
const commands = ["list", "last", "completion", "info"];
export function inspect(message: any, owner: string) {
    if (!message?.author?.bot || message.author.id !== settings.store.bot.trim()) return;
    const caught = /<@!?(\d+)>.*?caught \*\*(.+?)\*\*!/i.exec(message.content || "");
    if (caught?.[1] === owner) return "Caught · " + caught[2].slice(0,100);
    const lines = [message.content, ...(message.components ?? []).map(c => c.content),
        ...(message.embeds ?? []).flatMap(e => [e.rawTitle, e.rawDescription, e.title, e.description])];
    if (lines.some(s => typeof s === "string" && /A wild .+ (?:has )?appeared!/i.test(s))) return "Spawn";
}
function go(row: Entry) {
    const c = ChannelStore.getChannel(row.channel);
    if (!recent.includes(row) || !c || !PermissionStore.can(PermissionsBits.VIEW_CHANNEL, c)) return;
    closeModal(key);
    NavigationRouter.transitionTo("/channels/" + row.guild + "/" + row.channel + "/" + row.id);
}
function clear() { recent.length = 0; closeModal(key); }

export default definePlugin({
    name: "Balldex",
    description: "Get manual spawn alerts, review recent catches and prepare Ballsdex command drafts.",
    authors: [{ name: "SirPhantom89", id: 0n }, { name: "HexCord", id: 0n }],
    tags: ["Fun"],
    settings,
    contextMenus: { "textarea-context"(items) {
        const id = SelectedChannelStore.getChannelId();
        if (!settings.store.quick || !ChannelStore.getChannel(id)?.guild_id) return;
        items.push(<Menu.MenuItem id="hc-dex" label="Ballsdex drafts">
            {commands.map(name => <Menu.MenuItem key={name} id={"hc-dex-" + name} label={"/balls " + name}
                action={() => { if (id === SelectedChannelStore.getChannelId()) insertTextIntoChatInputBox("/balls " + name + " "); }}/>)}
        </Menu.MenuItem>);
    } },
    flux: {
        LOGOUT: clear,
        MESSAGE_CREATE({ message, optimistic }) {
            if (!message || optimistic || message.channel_id !== SelectedChannelStore.getChannelId()) return;
            const me = UserStore.getCurrentUser()?.id;
            const name = me && inspect(message, me);
            if (!name || recent.some(r => r.id === message.id)) return;
            const room = ChannelStore.getChannel(message.channel_id);
            if (!room?.guild_id || room.isNSFW()) return;
            const row = { id: message.id, name, channel: room.id, guild: room.guild_id };
            recent.unshift(row); recent.splice(50);
            if (name === "Spawn" && settings.store.alerts && !StreamerModeStore.enabled && PresenceStore.getStatus(me) !== "dnd")
                showNotification({ title: "Ballsdex", body: "A new spawn appeared. Click to view it.", noPersist: true, onClick: () => go(row) });
        }
    },
    toolboxActions: { "Review Ballsdex activity": () => openModal(props => <Modal {...props} title="This session">
        {!recent.length && <p>No spawns or catches in your open channels yet.</p>}
        {recent.map(row => <Button key={row.id} variant="secondary" onClick={() => go(row)}>
            {row.name} · {ChannelStore.getChannel(row.channel)?.name ?? "Unavailable"}
        </Button>)}
    </Modal>, { modalKey: key }) },
    stop: clear
});
