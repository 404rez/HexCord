// SPDX-License-Identifier: GPL-3.0-or-later
// Based on TestCord / Personify by x2b. Copyright 2024–2026 Vendicated and contributors.
import { definePluginSettings } from "@api/Settings";
import definePlugin, { OptionType } from "@utils/types";
import { Menu } from "@webpack/common";
import { localModel, modelOption } from "../TestCordAI/local";
import { DraftStore, DraftType, SelectedChannelStore } from "@webpack/common";

const settings = definePluginSettings({
    model: modelOption,
    style: { type: OptionType.STRING, description: "Describe the voice and tone to use.", default: "Polite and concise" },
    playful: { type: OptionType.BOOLEAN, description: "Use a shy, teasing tsundere style instead.", default: false },
    intensity: { type: OptionType.NUMBER, description: "Creativity from 0 to 10.", default: 5 }
});
const model = localModel("hc-personify");

export default definePlugin({
    name: "Personify",
    description: "Preview a draft in a chosen writing style using a local Ollama model.",
    authors: [{ name: "x2b", id: 0n }],
    tags: ["Chat", "Fun"],
    settings,
    stop: model.stop,
    flux: { LOGOUT: model.stop },
    contextMenus: {
        "textarea-context"(children) {
            const id = SelectedChannelStore.getChannelId();
            const text = id && DraftStore.getDraft(id, DraftType.ChannelMessage);
            if (!text?.trim() || /^\s*\/|\x60\x60\x60/.test(text)) return;
            children.push(<Menu.MenuItem id="hc-personify" label="Rewrite draft with local AI" action={() => {
                if (id !== SelectedChannelStore.getChannelId()) return;
                const { style, playful, intensity } = settings.store;
                const tone = playful ? "Shy and teasing, tsundere, with a playful tilde when appropriate." : style;
                model.preview("Rewrite draft", settings.store.model,
                    "Rewrite the following text in the same language. Preserve meaning, URLs and names. Output only the rewrite. Tone: " + tone,
                    text, Math.max(0, Math.min(10, intensity)) / 10);
            }} />);
        }
    }
});
