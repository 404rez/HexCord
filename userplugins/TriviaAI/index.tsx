// SPDX-License-Identifier: GPL-3.0-or-later
// Based on Argon / TriviaAI by yash. Copyright 2024–2026 Vendicated and contributors.
import { definePluginSettings } from "@api/Settings";
import definePlugin, { OptionType } from "@utils/types";
import { Menu } from "@webpack/common";
import { localModel, modelOption } from "../TestCordAI/local";

const settings = definePluginSettings({
    model: modelOption,
    explanation: { type: OptionType.BOOLEAN, description: "Ask for a brief explanation of the answer.", default: true },
    embeds: { type: OptionType.BOOLEAN, description: "Include quiz embeds and answer fields.", default: true }
});
const model = localModel("hc-trivia");

export default definePlugin({
    name: "TriviaAI",
    description: "Review a trivia question and its embed choices with a local Ollama model.",
    authors: [{ name: "yash", id: 0n }],
    tags: ["Chat", "Fun"],
    settings,
    stop: model.stop,
    flux: { LOGOUT: model.stop },
    contextMenus: {
        message(children, { message }) {
            if (!message || message.blocked) return;
            const parts = [message.content];
            if (settings.store.embeds) for (const embed of message.embeds ?? []) {
                parts.push(embed.rawTitle ?? embed.title, embed.rawDescription ?? embed.description);
                for (const field of embed.fields ?? []) parts.push(field.rawName ?? field.name, field.rawValue ?? field.value);
            }
            const question = parts.filter(s => typeof s === "string" && s.trim()).join("\n");
            if (!question) return;
            children.push(<Menu.MenuItem id="hc-trivia" label="Solve trivia with local AI" action={() =>
                model.preview("Trivia helper", settings.store.model, "Answer this trivia question. If options are given, pick one of those. " +
                (settings.store.explanation ? "Give a brief explanation." : "Only output the answer."), question)} />);
        }
    }
});
