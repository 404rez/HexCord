/*
 * Vencord, a Discord client mod
 * Copyright (c) 2026 Vendicated and contributors
 * SPDX-License-Identifier: GPL-3.0-or-later
 */
// HexCord adaptation of Equicord · src/equicordplugins/silenceUsers/index.ts
import definePlugin, { OptionType } from "@utils/types";
import { definePluginSettings } from "@api/Settings";
import { ChannelStore, Menu, UserStore } from "@webpack/common";
import { localFilter } from "../../prismdock/filter09";

const settings = definePluginSettings({
    users: { type: OptionType.STRING, default: "", description: "User IDs separated by commas" }
});
function ids() { return settings.store.users.split(",").map(s => s.trim()).filter(Boolean); }

export default definePlugin({
    name: "SilenceUsers",
    description: "Suppress incoming server mentions from selected users locally, leaving direct messages untouched.",
    authors: [{ name: "dka", id: 0n }, { name: "HexCord", id: 0n }],
    tags: ["Notifications", "Privacy"],
    settings,
    contextMenus: {
        "user-context"(children, { user }) {
            if (!user?.id) return;
            const muted = ids().includes(user.id);
            children.push(<Menu.MenuCheckboxItem id="hc-silence" label="Silence server mentions" checked={muted}
                action={() => { settings.store.users = (muted ? ids().filter(id => id !== user.id) : [...ids(), user.id]).join(", "); }}/>);
        }
    },
    ...localFilter(event => {
        if (event.type !== "MESSAGE_CREATE" && event.type !== "MESSAGE_UPDATE") return;
        const message = event.message;
        if (!message?.author?.id || !settings.store.users || !ids().includes(message.author.id)) return;
        const me = UserStore.getCurrentUser()?.id;
        if (!me || !ChannelStore.getChannel(message.channel_id)?.guild_id || Object.isFrozen(event)) return;
        const next = { ...message };
        if (Array.isArray(message.mentions))
            next.mentions = message.mentions.filter((u: string | { id: string; }) => (typeof u === "string" ? u : u.id) !== me);
        if (message.mention_roles) next.mention_roles = [];
        if (message.mention_everyone) next.mention_everyone = false;
        event.message = next;
    })
});
