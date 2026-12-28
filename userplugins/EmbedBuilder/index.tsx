// SPDX-License-Identifier: GPL-3.0-or-later
// Based on Esharq / EmbedBuilder by Mifu and LOSTSTR. Copyright 2024–2026 Vendicated and contributors.
import { definePluginSettings } from "@api/Settings";
import definePlugin, { OptionType } from "@utils/types";
import { ApplicationCommandInputType, ApplicationCommandOptionType, findOption, RequiredMessageOption, sendBotMessage } from "@api/Commands";
import { copyToClipboard } from "@utils/clipboard";

const settings = definePluginSettings({
    defaultColor: { type: OptionType.STRING, description: "Default hex color.", default: "#c5c5ce" },
    autoCopy: { type: OptionType.BOOLEAN, description: "Copy the generated JSON.", default: true }
});
function stringOption(name: string, description: string, required = false) {
    return { name, description, required, type: ApplicationCommandOptionType.STRING as const };
}

export default definePlugin({
    name: "EmbedBuilder",
    description: "Create local embed JSON with /embedbuild or /embedfield for use with a bot.",
    authors: [{ name: "Mifu and LOSTSTR", id: 0n }],
    tags: ["Commands", "Utility"],
    settings,
    dependencies: ["CommandsAPI"],
    commands: ["embedbuild", "embedfield"].map(name => ({
        name,
        description: "Format an embed as local JSON.",
        inputType: ApplicationCommandInputType.BUILT_IN,
        options: [
            stringOption("title", "Embed title", true),
            ...(name === "embedfield" ? [stringOption("fields", "Name:value|Name:value", true)]
                : [stringOption("description", "Body text", true), stringOption("image", "HTTPS image URL"),
                    stringOption("thumbnail", "HTTPS thumbnail URL"), stringOption("footer", "Footer text")]),
            stringOption("color", "Six-digit hex color")
        ],
        execute(opts, ctx) {
            const get = (key: string) => findOption(opts, key, "").trim();
            const report = (content: string) => sendBotMessage(ctx.channel.id, { content });
            const color = (get("color") || settings.store.defaultColor).replace(/^#/, "");
            if (!/^[\da-f]{6}$/i.test(color)) return void report("Enter six hex digits for the color.");
            const embed: Record<string, unknown> = {
                title: get("title"), color: parseInt(color, 16), timestamp: new Date().toISOString()
            };
            if (get("title").length > 256 || get("description").length > 4096 || get("footer").length > 2048)
                return void report("Title, description or footer is too long.");
            if (name === "embedfield") {
                const fields = get("fields").split("|").map(pair => {
                    const [label, ...rest] = pair.split(":");
                    return { name: label.trim(), value: rest.join(":").trim(), inline: false };
                });
                if (fields.length > 25 || fields.some(f => !f.name || !f.value || f.name.length > 256 || f.value.length > 1024))
                    return void report("Use up to 25 fields formatted as Name:value.");
                embed.fields = fields;
            } else {
                embed.description = get("description");
                if (get("footer")) embed.footer = { text: get("footer") };
                for (const key of ["image", "thumbnail"]) if (get(key)) {
                    const url = get(key);
                    if (!/^https:\/\/\S+$/i.test(url) || !URL.canParse(url)) return void report("Use HTTPS image URLs.");
                    embed[key] = { url };
                }
            }
            const json = JSON.stringify({ embeds: [embed] }, null, 2);
            if (settings.store.autoCopy) copyToClipboard(json);
            report("\x60\x60\x60json\n" + json.replaceAll("\x60", "\\u0060") + "\n\x60\x60\x60");
        }
    }))
});
