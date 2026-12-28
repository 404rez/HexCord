// SPDX-License-Identifier: GPL-3.0-or-later
// Based on OpenCord / ChineseWhispers by x2b. Copyright 2024–2026 Vendicated and contributors.
import { definePluginSettings } from "@api/Settings";
import definePlugin, { OptionType } from "@utils/types";
import { ApplicationCommandInputType, ApplicationCommandOptionType, findOption, RequiredMessageOption, sendBotMessage } from "@api/Commands";

const settings = definePluginSettings({
    route: { type: OptionType.STRING, description: "Comma-separated language codes, ending with the output language (2–5).", default: "fr,ja,en" },
    shuffle: { type: OptionType.BOOLEAN, description: "Randomize intermediate languages.", default: false }
});
let active: AbortController | undefined;

export default definePlugin({
    name: "ChineseWhispers",
    description: "Run /whisperchain through several Google Translate languages and see the result locally.",
    authors: [{ name: "x2b", id: 0n }],
    tags: ["Commands", "Fun"],
    settings,
    dependencies: ["CommandsAPI"],
    stop() { active?.abort(); active = undefined; },
    commands: [{
        name: "whisperchain",
        description: "Send up to 300 characters through Google Translate multiple times.",
        inputType: ApplicationCommandInputType.BUILT_IN,
        options: [RequiredMessageOption],
        async execute(opts, ctx) {
            const report = (content: string) => sendBotMessage(ctx.channel.id, { content });
            const route = settings.store.route.split(",").map(x => x.trim());
            let text = findOption(opts, "message", "").trim();
            if (active) return void report("Translation already running.");
            if (!text || text.length > 300 || route.length < 2 || route.length > 5 || route.some(x => !/^[a-z]{2,3}(-[a-z]{2})?$/i.test(x)))
                return void report("Use 1–300 characters and configure 2–5 valid language codes.");
            if (settings.store.shuffle) for (let i = route.length - 2; i > 0; i--) {
                const j = Math.floor(Math.random() * (i + 1));
                [route[i], route[j]] = [route[j], route[i]];
            }
            const request = active = new AbortController();
            try {
                let from = "auto";
                for (const to of route) {
                    const query = new URLSearchParams({ client: "gtx", sl: from, tl: to, dt: "t", dj: "1", q: text });
                    const res = await fetch("https://translate.googleapis.com/translate_a/single?" + query, {
                        credentials: "omit", redirect: "error", referrerPolicy: "no-referrer",
                        signal: AbortSignal.any([request.signal, AbortSignal.timeout(7000)])
                    });
                    if (!res.ok) throw Error();
                    text = (await res.json()).sentences.map(s => s.trans).join("");
                    if (request.signal.aborted) return;
                    if (!text || text.length > 1200) throw Error();
                    from = to;
                }
                report(route.join(" → ") + "\n\x60\x60\x60\n" + text.replaceAll("\x60", "ˋ") + "\n\x60\x60\x60");
            } catch {
                if (!request.signal.aborted) report("Translation chain failed.");
            } finally { if (active === request) active = undefined; }
        }
    }]
});
