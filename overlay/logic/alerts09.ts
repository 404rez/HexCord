// SPDX-License-Identifier: GPL-3.0-or-later
import { showNotification } from "@api/Notifications";
import { ChannelStore, GuildStore, NavigationRouter, PresenceStore, RelationshipStore, SelectedChannelStore, showToast, UserGuildSettingsStore, UserStore } from "@webpack/common";

interface Incoming {
    id: string;
    channel_id: string;
    author: { id: string; username: string; bot?: boolean; };
    content?: string;
    mentions?: (string | { id: string; username?: string; })[];
    mention_everyone?: boolean;
    state?: string;
}

export function inspect(message: Incoming, active = false, skipMuted = true) {
    const me = UserStore.getCurrentUser()?.id;
    const id = message?.channel_id;
    if (!me || !message?.id || !id || !message.author?.id || me === message.author.id ||
        message.state === "SENDING" || RelationshipStore.isBlockedOrIgnored(message.author.id) ||
        PresenceStore.getStatus(me) === "dnd" || (!active && SelectedChannelStore.getChannelId() === id)) return;
    const channel = ChannelStore.getChannel(id);
    if (!channel || (skipMuted && UserGuildSettingsStore.isGuildOrCategoryOrChannelMuted(channel.guild_id ?? null, id))) return;
    const guild = channel.guild_id && GuildStore.getGuild(channel.guild_id);
    const location = guild ? guild.name + " · #" + channel.name : "Direct messages";
    const direct = !!message.mentions?.some(u => (typeof u === "string" ? u : u.id) === me);
    return { me, location, direct, dm: [1, 3].includes(channel.type), message,
        path: "/channels/" + (channel.guild_id || "@me") + "/" + id + "/" + message.id };
}

type Hit = NonNullable<ReturnType<typeof inspect>>;
const sent = new Set<string>();

export function notify(hit: Hit, title: string, preview = false) {
    const { message, me, path, location } = hit;
    if (sent.has(message.id)) return;
    sent.add(message.id);
    if (sent.size > 256) sent.delete(sent.values().next().value!);
    const snippet = preview && message.content?.slice(0, 180).replace(/<@!?(\d+)>/g, (tag, id) => {
        const user = message.mentions?.find(u => (typeof u === "string" ? u : u.id) === id);
        const name = typeof user === "string" ? UserStore.getUser(user)?.username : user?.username;
        return name ? "@" + name : tag;
    });
    void showNotification({
        title, body: snippet ? location + "\n" + snippet : location, noPersist: true,
        onClick: () => { if (me === UserStore.getCurrentUser()?.id) NavigationRouter.transitionTo(path); }
    }).catch(() => showToast({ text: "Could not show a message notification.", variant: "critical" }));
}

export function resetAlerts() { sent.clear(); }
