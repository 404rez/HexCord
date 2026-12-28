// HexCord adaptation of OpenCord · src/testcordplugins/statuscommand/index.tsx
/*
 * Vencord, a Discord client mod
 * Copyright (c) 2026 Vendicated and contributors
 * SPDX-License-Identifier: GPL-3.0-or-later
 */

import { ApplicationCommandInputType, ApplicationCommandOptionType, sendBotMessage } from "@api/Commands";
import definePlugin from "@utils/types";
import { presence, resetPresence } from "../../prismdock/presence10";

let timer: ReturnType<typeof setTimeout> | undefined;
function cancel() {
    clearTimeout(timer);
    timer = undefined;
}
export function duration(text: string) {
    if (!/^(?:\d{1,8}[smhd]\s*)+$/i.test(text)) return 0;
    let seconds = 0;
    for (const [,n,unit] of text.toLowerCase().matchAll(/(\d+)([smhd])/g))
        seconds += Number(n) * ({s:1,m:60,h:3600,d:86400}[unit] ?? 0);
    return seconds <= 7 * 86400 ? seconds * 1000 : 0;
}

export default definePlugin({
    name: "StatusCommand",
    description: "Set a temporary status with /status for up to seven days during this session.",
    authors: [{ name: "x2b", id: 0n }, { name: "nnenaza", id: 0n }],
    dependencies: ["UserSettingsAPI", "CommandsAPI"],
    stop() { cancel(); void presence("command"); },
    flux: { LOGOUT() { cancel(); resetPresence(); } },
    commands: [{
        name: "status",
        description: "Set your status for a specific duration",
        inputType: ApplicationCommandInputType.BUILT_IN,
        options: [
            {
                name: "presence",
                description: "The status to set",
                type: ApplicationCommandOptionType.STRING,
                required: true,
                choices: [
                    { name: "Online", value: "online", label: "Online" },
                    { name: "Idle", value: "idle", label: "Idle" },
                    { name: "Do Not Disturb", value: "dnd", label: "Do Not Disturb" },
                    { name: "Invisible (Offline)", value: "invisible", label: "Invisible (Offline)" }
                ]
            },
            {
                name: "duration",
                description: "Duration (e.g. 1h, 30m, 1h 30m, 900s, 2d)",
                type: ApplicationCommandOptionType.STRING,
                required: true
            }
        ],

        async execute(opts, ctx) {
            const value = String(opts.find(o => o.name === "presence")?.value);
            const delay = duration(String(opts.find(o => o.name === "duration")?.value).trim());
            if (!delay || !["online", "idle", "dnd", "invisible"].includes(value)) {
                sendBotMessage(ctx.channel.id, { content: "Choose a status and a duration from 1s to 7d." });
                return;
            }
            cancel();
            timer = setTimeout(() => { void presence("command"); }, delay);
            if (await presence("command", value))
                sendBotMessage(ctx.channel.id, { content: "Temporary status set for this session." });
        }
    }]
});
