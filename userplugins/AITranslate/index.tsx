// SPDX-License-Identifier: GPL-3.0-or-later
// Based on OpenCord / AITranslate by MasuRii. Copyright 2024–2026 Vendicated and contributors.
import { definePluginSettings } from "@api/Settings";
import definePlugin, { OptionType } from "@utils/types";
import { Menu } from "@webpack/common";
import { localModel, modelOption } from "../TestCordAI/local";
import { DraftStore, DraftType, SelectedChannelStore } from "@webpack/common";

const settings = definePluginSettings({
    model: modelOption,
    target: { type: OptionType.STRING, description: "Target language.", default: "English" },
    formal: { type: OptionType.BOOLEAN, description: "Use a formal register.", default: false },
    glossary: { type: OptionType.STRING, description: "Terms to leave untranslated, separated by commas.", default: "" }
});
const model = localModel("hc-ai-translate");

export default definePlugin({
    name: "AITranslate",
    description: "Translate a draft into your target language using a local Ollama model before sending.",
    authors: [{ name: "MasuRii", id: 0n }],
    tags: ["Chat", "Utility"],
    settings,
    stop: model.stop,
    flux: { LOGOUT: model.stop },
    contextMenus: {
        "textarea-context"(children) {
            const id = SelectedChannelStore.getChannelId();
            const text = id && DraftStore.getDraft(id, DraftType.ChannelMessage);
            if (!text?.trim() || /^\s*\//.test(text)) return;
            children.push(<Menu.MenuItem id="hc-local-translate" label={"Translate draft into " + settings.store.target}
                subtext="Review in local Ollama before copying" action={() => {
                    if (id !== SelectedChannelStore.getChannelId()) return;
                    const { target, formal, glossary } = settings.store;
                    model.preview("Translate draft", settings.store.model,
                        "Translate into " + target + ". Output only the translation. Preserve URLs, mentions and code. Use " +
                        (formal ? "formal" : "natural conversational") + " language. Keep these terms unchanged: " + glossary, text);
                }} />);
        }
    }
});
