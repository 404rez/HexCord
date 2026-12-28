/*
 * Vencord, a Discord client mod
 * Copyright (c) 2025 Vendicated and contributors
 * SPDX-License-Identifier: GPL-3.0-or-later
 */
// HexCord adaptation of Equicord · src/equicordplugins/betterCommands/index.ts
import definePlugin, { OptionType } from "@utils/types";
import { definePluginSettings } from "@api/Settings";
import { ApplicationCommandInputType, ApplicationCommandOptionType, findOption, sendBotMessage } from "@api/Commands";
import { FluxDispatcher, UserStore } from "@webpack/common";

const settings = definePluginSettings({
    autoFillArguments: { type: OptionType.BOOLEAN, default: true, restartNeeded: true, description: "Include optional arguments when completing a command" }
});

export default definePlugin({
    name: "BetterCommands",
    description: "Fill optional slash-command arguments and refresh the application command index with /refreshcommands.",
    authors: [{ name: "thororen", id: 0n }, { name: "HexCord", id: 0n }],
    tags: ["Commands", "Shortcuts"],
    settings,
    dependencies: ["CommandsAPI"],
    patches: [{
        find: 'applicationCommand",',
        predicate: () => settings.store.autoFillArguments,
        replacement: { match: /\(\i\.required.{0,20}\]\)/, replace: "true" }
    }],
    commands: [{
        name: "refreshcommands",
        description: "Request a fresh command list for this channel and optionally an application",
        inputType: ApplicationCommandInputType.BUILT_IN,
        options: [{ name: "application", type: ApplicationCommandOptionType.USER, description: "Optional bot account" }],
        async execute(opts, ctx) {
            const id = ctx.channel.id;
            const bot = findOption(opts, "application") as string | undefined;
            if (bot && !UserStore.getUser(bot)?.bot) {
                sendBotMessage(id, { content: "Choose an application bot." });
                return;
            }
            const targets = [{ type: "channel", channelId: id } as Record<string,string>];
            if (ctx.channel.guild_id) targets.push({ type: "guild", guildId: ctx.channel.guild_id });
            if (bot) targets.push({ type: "application", applicationId: bot });
            try {
                for (const target of targets) await FluxDispatcher.dispatch({ type: "APPLICATION_COMMAND_INDEX_FETCH_REQUEST", target });
                sendBotMessage(id, { content: "Requested a command refresh." });
            } catch { sendBotMessage(id, { content: "Could not request a command refresh." }); }
        }
    }]
});
