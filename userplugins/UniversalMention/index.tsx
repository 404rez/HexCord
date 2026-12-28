// SPDX-License-Identifier: GPL-3.0-or-later
// Based on Argon / UniversalMention by justjxke. Copyright 2024–2026 Vendicated and contributors.
import { definePluginSettings } from "@api/Settings";
import definePlugin, { OptionType } from "@utils/types";
import { insertTextIntoChatInputBox } from "@utils/discord";
import { ChannelStore, Menu, UserStore } from "@webpack/common";

const settings = definePluginSettings({
    onlyDMs: { type: OptionType.BOOLEAN, description: "Only suggest users with an existing DM.", default: true },
    bots: { type: OptionType.BOOLEAN, description: "Include bots.", default: false }
});

export default definePlugin({
    name: "UniversalMention",
    description: "Find a cached user by selecting a name in the draft and insert a mention from its menu.",
    authors: [{ name: "justjxke", id: 0n }],
    tags: ["Chat"],
    settings,
    contextMenus: {
        "textarea-context"(children) {
            const query = window.getSelection()?.toString().trim().replace(/^@/, "").toLowerCase();
            if (!query || query.length < 2 || query.length > 32) return;
            const users: import("@vencord/discord-types").User[] = [];
            for (const user of Object.values(UserStore.getUsers())) {
                if (user.bot && !settings.store.bots) continue;
                if (![user.globalName, user.username].some(name => name?.toLowerCase().includes(query))) continue;
                if (settings.store.onlyDMs && !ChannelStore.getDMFromUserId(user.id)) continue;
                users.push(user);
                if (users.length === 10) break;
            }
            if (!users.length) return;
            children.push(<Menu.MenuItem id="hc-universal" label="Mention cached user">
                {users.map(user => <Menu.MenuItem id={"hc-universal-" + user.id} key={user.id}
                    label={user.username} subtext={user.globalName || user.id}
                    action={() => insertTextIntoChatInputBox("<@" + user.id + "> ")} />)}
            </Menu.MenuItem>);
        }
    }
});
