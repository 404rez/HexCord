// SPDX-License-Identifier: GPL-3.0-or-later
// Local adaptation of TestCord / uwulock by dsghwww_41599.
// Copyright (c) 2026 Vendicated and contributors.
import { definePluginSettings } from "@api/Settings";
import definePlugin, { OptionType } from "@utils/types";
import { ChannelStore, Menu, UserStore } from "@webpack/common";

const settings = definePluginSettings({
    rules: { type: OptionType.STRING, description: "Local previews. Right-click a user to add or remove an account:user:server rule. * covers all servers. Clear to reset.", default: "" },
    english: { type: OptionType.BOOLEAN, description: "Transform English text.", default: true },
    russian: { type: OptionType.BOOLEAN, description: "Transform Russian text.", default: true }
});

export function transform(text: string, english: boolean, russian: boolean) {
    if (!text || text.length > 4000 || /[|<>@]|https?:\/\/|\x60/i.test(text)) return "";
    let result = text;
    if (english) result = result.replace(/[rl]/g, "w").replace(/[RL]/g, "W").replace(/([nN])(?=[aeiouAEIOU])/g, "$1y");
    if (russian) result = result.replace(/[рл]/g, "в").replace(/[РЛ]/g, "В").replace(/([нН])а/g, "$1я").replace(/([нН])о/g, "$1ё");
    return result === text ? "" : result;
}

let cached = "";
let parsed = new Set<string>();
export function rules(value: string) {
    if (value !== cached) {
        cached = value;
        parsed = new Set(value.split(/[,\s]+/).filter(Boolean));
    }
    return parsed;
}

export default definePlugin({
    name: "UwULock",
    description: "Right-click users to show playful English and Russian readings below their messages locally, everywhere or per server.",
    authors: [{ name: "dsghwww_41599", id: 0n }],
    tags: ["Chat", "Fun"],
    settings,
    dependencies: ["MessageAccessoriesAPI"],
    contextMenus: {
        "user-context"(children, { user, guildId, channel }) {
            const owner = UserStore.getCurrentUser()?.id;
            if (!owner || !user?.id) return;
            const server = guildId || channel?.guild_id;
            const item = (scope: string, label: string) => {
                const key = [owner, user.id, scope].join(":");
                return <Menu.MenuCheckboxItem id={"hc-uwu-" + scope} label={label} checked={rules(settings.store.rules).has(key)} action={() => {
                    if (owner !== UserStore.getCurrentUser()?.id) return;
                    const next = new Set(rules(settings.store.rules));
                    if (!next.delete(key)) next.add(key);
                    settings.store.rules = [...next].join(", ");
                }} />;
            };
            children.push(<Menu.MenuItem id="hc-uwu-local" label="UwU preview">
                {item("*", "Everywhere")}
                {server && item(server, "In this server")}
            </Menu.MenuItem>);
        }
    },
    renderMessageAccessory({ message }) {
        const { rules: list, english, russian } = settings.use(["rules", "english", "russian"]);
        const owner = UserStore.getCurrentUser()?.id;
        if (!owner || !list || !message?.author?.id || message.webhook_id || message.author.bot || !message.content) return null;
        const prefix = owner + ":" + message.author.id + ":";
        const selected = rules(list);
        const server = ChannelStore.getChannel(message.channel_id)?.guild_id;
        if (!selected.has(prefix + "*") && !(server && selected.has(prefix + server))) return null;
        const reading = transform(message.content, english, russian);
        return reading ? <div style={{ color: "var(--text-muted)", overflowWrap: "anywhere", whiteSpace: "pre-wrap" }}>
            <strong>Local UwU preview · </strong>{reading}
        </div> : null;
    },
    stop() { rules(""); }
});
