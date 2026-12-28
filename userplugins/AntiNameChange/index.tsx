// HexCord adaptation of OpenCord · src/testcordplugins/antiNameChange/index.ts
/*
 * Vencord, a Discord client mod
 * Copyright (c) 2025 nin0
 * SPDX-License-Identifier: GPL-3.0-or-later
 */

import { definePluginSettings } from "@api/Settings";
import definePlugin, { OptionType } from "@utils/types";
import { ApplicationCommandInputType, sendBotMessage } from "@api/Commands";
import { openUserProfile as openProfile } from "@utils/discord";
import { UserStore } from "@webpack/common";

const settings = definePluginSettings({
    ids: { description: "Account IDs for one contact, comma separated", type: OptionType.STRING, default: "" },
    alias: { description: "Mention alias without @", type: OptionType.STRING, default: "" }
});
let last = "";
function ids() { return settings.store.ids.split(",").map(s => s.trim()).filter(s => /^\d{16,22}$/.test(s)); }
function transform(_channel: string, msg: { content: string; }) {
    const alias = settings.store.alias.trim();
    if (!last || !ids().includes(last) || !/^[a-zA-Z0-9_]{1,32}$/.test(alias) || !msg.content) return;
    if (["everyone", "here"].includes(alias.toLowerCase())) return;
    msg.content = msg.content.replace(new RegExp("(^|\\s)@" + alias + "(?=\\s|$)", "g"), "$1<@" + last + ">");
}
export default definePlugin({
    name: "AntiNameChange",
    description: "Use a mention alias or /aliasprofile for the most recently active account of one contact.",
    authors: [{ name: "nin0dev", id: 0n }],
    settings,
    dependencies: ["MessageEventsAPI", "CommandsAPI"],
    onBeforeMessageSend: transform,
    onBeforeMessageEdit(channelId, _id, msg) { transform(channelId, msg); },
    stop() { last = ""; },
    flux: {
        LOGOUT() { last = ""; },
        MESSAGE_CREATE({ message }) {
            if (settings.store.ids && message.author?.id && ids().includes(message.author.id)) last = message.author.id;
        }
    },
    commands: [{
        name: "aliasprofile",
        inputType: ApplicationCommandInputType.BUILT_IN,
        description: "Open the last active account for your configured contact",
        execute(_, ctx) {
            if (last && ids().includes(last) && UserStore.getUser(last)) void openProfile(last);
            else sendBotMessage(ctx.channel.id, { content: "No activity from this contact yet." });
        }
    }]
});
