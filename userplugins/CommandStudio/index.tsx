// SPDX-License-Identifier: GPL-3.0-or-later
// Based on Kittycord / CommandStudio by Kittycord. Copyright 2024–2026 Vendicated and contributors.
import { definePluginSettings } from "@api/Settings";
import definePlugin, { OptionType } from "@utils/types";
import { ApplicationCommandInputType, ApplicationCommandOptionType, findOption, RequiredMessageOption, sendBotMessage } from "@api/Commands";
import { copyToClipboard } from "@utils/clipboard";
import { UserStore } from "@webpack/common";

const settings = definePluginSettings({
    templates: { type: OptionType.STRING, description: "Separate name=template pairs with |. Use {args}, {1}–{9}, {me}, {channel} or {date}.", default: "hello=Hello {1}!|ticket=Issue in {channel} on {date} — {args}" },
    copy: { type: OptionType.BOOLEAN, description: "Also copy the result for pasting into a draft.", default: true }
});

export default definePlugin({
    name: "CommandStudio",
    description: "Expand personal command templates with /studio and arguments into local previews.",
    authors: [{ name: "Kittycord", id: 0n }],
    tags: ["Commands", "Chat"],
    settings,
    dependencies: ["CommandsAPI"],
    commands: [{
        name: "studio",
        description: "Preview a custom command by name followed by arguments. Use list for available triggers.",
        inputType: ApplicationCommandInputType.BUILT_IN,
        options: [RequiredMessageOption],
        execute(opts, ctx) {
            const [key, ...words] = findOption(opts, "message", "").trim().split(/\s+/);
            const templates = new Map<string, string>();
            for (const raw of settings.store.templates.split("|")) {
                const [name, ...parts] = raw.split("=");
                if (/^[\w-]{1,32}$/.test(name.trim()) && parts.join("=").trim())
                    templates.set(name.trim().toLowerCase(), parts.join("=").trim());
            }
            const template = templates.get(key.toLowerCase());
            const report = (content: string) => sendBotMessage(ctx.channel.id, { content });
            if (!template || key === "list") {
                report("Available commands — " + ([...templates.keys()].join(", ") || "none"));
                return;
            }
            const params = new Map([["args", words.join(" ")], ["me", UserStore.getCurrentUser()?.username ?? ""],
                ["channel", ctx.channel.name || ctx.channel.id], ["date", new Date().toLocaleDateString()]]);
            const text = template.replace(/\{(args|[1-9]|me|channel|date)\}/g, (_, key) => params.get(key) ?? words[Number(key) - 1] ?? "");
            if (!text.trim() || text.length > 2000) return void report("The output must contain 1–2000 characters.");
            if (settings.store.copy) copyToClipboard(text);
            report("\x60\x60\x60\n" + text.replaceAll("\x60", "ˋ") + "\n\x60\x60\x60");
        }
    }]
});
