// HexCord adaptation of OpenCord · src/testcordplugins/venfetch/index.ts
/*
 * Vencord, a Discord client mod
 * Copyright (c) 2024 Vendicated and contributors
 * SPDX-License-Identifier: GPL-3.0-or-later
 */

import { ApplicationCommandInputType, sendBotMessage } from "@api/Commands";
import { isPluginEnabled, plugins } from "@api/PluginManager";
import definePlugin from "@utils/types";

export default definePlugin({
    name: "VenFetch",
    description: "Run /venfetch for a local build, platform, plugin, uptime and renderer memory report.",
    authors: [{ name: "nin0dev", id: 0n }],
    dependencies: ["CommandsAPI"],
    commands: [{
        name: "venfetch",
        description: "Show the local HexCord runtime summary",
        inputType: ApplicationCommandInputType.BUILT_IN,
        execute(_, ctx) {
            const visible = Object.values(plugins).filter(p => !p.required && !p.hidden && !p.name.endsWith("API"));
            const memory = (performance as Performance & { memory?: { usedJSHeapSize: number; }; }).memory;
            const lines = [
                "✳  HexCord 1.0 · " + VERSION,
                "Client   " + (IS_WEB ? "Web" : "Desktop") + " · " + navigator.platform,
                "Built    " + new Date(BUILD_TIMESTAMP).toLocaleDateString(),
                "Plugins  " + visible.filter(p => isPluginEnabled(p.name)).length + " enabled of " + visible.length,
                "Uptime   " + Math.floor(performance.now() / 60000) + " minutes",
                "Heap     " + (memory ? Math.round(memory.usedJSHeapSize / 1048576) + " MiB" : "Unavailable")
            ];
            sendBotMessage(ctx.channel.id, { content: "```text\n" + lines.join("\n") + "\n```" });
        }
    }]
});
