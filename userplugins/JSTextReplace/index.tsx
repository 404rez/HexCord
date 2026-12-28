// SPDX-License-Identifier: GPL-3.0-or-later
// Based on OpenCord / JSTextReplace by nin0dev and x2b. Copyright 2024–2026 Vendicated and contributors.
import { definePluginSettings } from "@api/Settings";
import definePlugin, { OptionType } from "@utils/types";
import { ChannelStore, GuildStore, UserStore } from "@webpack/common";

const settings = definePluginSettings({
    rules: { type: OptionType.STRING, description: "find=expression pairs separated by |. Try #here=_.channel.name or wow=_.match.toUpperCase().", default: "" },
    condition: { type: OptionType.STRING, description: "Only apply replacements if the message also contains this text.", default: "" },
    sensitive: { type: OptionType.BOOLEAN, description: "Require exact capitalization.", default: true }
});

// Interpret only the named fields and transformations below. No dynamic property lookup.
function value(expression: string, match: string, id: string) {
    const parsed = /^_\.(match|channel\.name|guild\.name|member\.username)(?:\.(toUpperCase|toLowerCase|trim)\(\)|\.slice\((\d{1,3}),\s*(\d{1,3})\))?$/.exec(expression);
    if (!parsed) return match;
    const channel = ChannelStore.getChannel(id);
    let text: string | undefined;
    switch (parsed[1]) {
        case "match": text = match; break;
        case "channel.name": text = channel?.name; break;
        case "guild.name": text = channel?.guild_id ? GuildStore.getGuild(channel.guild_id)?.name : undefined; break;
        case "member.username": text = UserStore.getCurrentUser()?.username; break;
    }
    if (!text || /[@<>\x60\r\n]|https?:|www\./i.test(text)) return match;
    if (parsed[3]) return Array.from(text).slice(Number(parsed[3]), Number(parsed[4])).join("") || match;
    switch (parsed[2]) {
        case "toUpperCase": return text.toUpperCase();
        case "toLowerCase": return text.toLowerCase();
        case "trim": return text.trim();
    }
    return text;
}

export default definePlugin({
    name: "JSTextReplace",
    description: "Use a restricted set of JavaScript string expressions in conditional outgoing text rules.",
    authors: [{ name: "nin0dev and x2b", id: 0n }],
    tags: ["Chat", "Utility"],
    settings,
    dependencies: ["MessageEventsAPI"],
    onBeforeMessageSend(id, message) {
        const { rules, condition, sensitive } = settings.store;
        const text = message.content;
        if (!text?.trim() || !rules.trim() || /^\s*[!/>]|https?:|www\.|[@<>\x60]|\|\|/i.test(text)) return;
        if (condition && !text.includes(condition)) return;
        const normalize = (s: string) => sensitive ? s : s.toLowerCase();
        const table = new Map<string, string>();
        for (const pair of rules.split("|").slice(0, 40)) {
            const [find, expr] = pair.split("=").map(raw => raw.trim());
            if (find && expr && /^[#\p{L}\d_-]{1,48}$/u.test(find)) table.set(normalize(find), expr);
        }
        const output = text.replace(/[#\p{L}\d_-]+/gu, match => {
            const expr = table.get(normalize(match));
            return expr ? value(expr, match, id) : match;
        });
        if (output.length <= 2000) message.content = output;
    }
});
