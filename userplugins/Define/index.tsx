// SPDX-License-Identifier: GPL-3.0-or-later
// Based on evencord / Define by Sharp. Copyright 2024–2026 Vendicated and contributors.
import { ApplicationCommandInputType, findOption, RequiredMessageOption, sendBotMessage } from "@api/Commands";
import definePlugin from "@utils/types";

let controller: AbortController | undefined;
const clean = (s: unknown) => typeof s === "string" ? s.replace(/[\x60*_@~<>[\]()\\|]/g, "").replace(/\s+/g, " ").slice(0, 245) : "";

export default definePlugin({
    name: "Define",
    description: "Look up one English word with /define using dictionaryapi.dev. Results appear locally.",
    authors: [{ name: "Sharp", id: 0n }],
    tags: ["Commands", "Utility"],
    dependencies: ["CommandsAPI"],
    stop() {
        controller?.abort();
        controller = undefined;
    },
    commands: [{
        name: "define",
        description: "Send one English word to dictionaryapi.dev for a local definition.",
        inputType: ApplicationCommandInputType.BUILT_IN,
        options: [RequiredMessageOption],
        async execute(opts, ctx) {
            const word = findOption(opts, "message", "").trim();
            const report = (content: string) => sendBotMessage(ctx.channel.id, { content });
            if (!/^[a-z][a-z'-]{0,47}$/i.test(word)) {
                report("Enter one English word.");
                return;
            }
            controller?.abort();
            const request = controller = new AbortController();
            try {
                const response = await fetch("https://api.dictionaryapi.dev/api/v2/entries/en/" + encodeURIComponent(word), {
                    credentials: "omit", redirect: "error", referrerPolicy: "no-referrer",
                    signal: AbortSignal.any([request.signal, AbortSignal.timeout(8000)])
                });
                const entry = response.ok ? (await response.json())?.[0] : null;
                if (request.signal.aborted) return;
                const lines = [word + " " + clean(entry?.phonetic)];
                for (const meaning of entry?.meanings?.slice(0, 3) ?? []) {
                    const def = meaning?.definitions?.[0];
                    if (!def?.definition) continue;
                    lines.push(clean(meaning.partOfSpeech) + " — " + clean(def.definition));
                    if (def.example) lines.push("Example: " + clean(def.example));
                }
                report(lines.length > 1 ? lines.join("\n") : "No definition found.");
            } catch {
                if (!request.signal.aborted) report("Dictionary lookup failed.");
            } finally {
                if (controller === request) controller = undefined;
            }
        }
    }]
});
