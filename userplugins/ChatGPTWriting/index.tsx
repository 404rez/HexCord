// SPDX-License-Identifier: GPL-3.0-or-later
// Based on Endcord / ChatGPTWriting by rootpoi and kraethis. Copyright 2024–2026 Vendicated and contributors.
import { definePluginSettings } from "@api/Settings";
import definePlugin, { OptionType } from "@utils/types";
import { ChatBarButton } from "@api/ChatButtons";

const settings = definePluginSettings({
    active: { type: OptionType.BOOLEAN, description: "Transform outgoing plain messages.", default: false },
    faces: { type: OptionType.BOOLEAN, description: "Append kaomoji.", default: true },
    emoji: { type: OptionType.BOOLEAN, description: "Append emoji.", default: true },
    correct: { type: OptionType.BOOLEAN, description: "Fix common English typing errors.", default: false }
});

function Icon() { return <span aria-hidden="true">☺</span>; }

const moods: [RegExp, string, string][] = [
    [/\b(love|heart|valentine|crush)\b/i, "💜", "(♡˙︶˙♡)"],
    [/\b(happy|great|excited|awesome|yay|glad)\b/i, "😄", "(＾▽＾)"],
    [/\b(sad|sorry|miss|lonely|upset|unfortunately)\b/i, "😢", "(╥﹏╥)"],
    [/\b(angry|mad|hate|worst|annoying)\b/i, "😤", "(ง •̀_•́)ง"],
    [/\b(why|what|how|confused)\b|\?/i, "🤔", "(・・?)"],
    [/./, "✨", "(・ω・)"]
];
function transform(text: string) {
    const { faces, emoji, correct } = settings.store;
    const [, smile, face] = moods.find(([pattern]) => pattern.test(text))!;
    if (correct) text = text.replace(/\bi\b/g, "I").replace(/\bteh\b/gi, "the").replace(/\bim\b/gi, "I'm").replace(/\s+([!?.,])/g, "$1");
    return [text, emoji && smile, faces && face].filter(Boolean).join(" ");
}

export default definePlugin({
    name: "ChatGPTWriting",
    description: "Add tone-matched emoji and kaomoji with a composer toggle. Uses local rules.",
    authors: [{ name: "rootpoi and kraethis", id: 0n }],
    tags: ["Chat", "Fun"],
    settings,
    dependencies: ["MessageEventsAPI", "ChatInputButtonAPI"],
    chatBarButton: {
        icon: Icon,
        render({ isMainChat }) {
            const { active } = settings.use(["active"]);
            if (!isMainChat) return null;
            return <ChatBarButton tooltip={(active ? "Disable " : "Enable ") + "tone matching"}
                onClick={() => { settings.store.active = !settings.store.active; }}>
                <span style={{ color: active ? "var(--text-brand)" : undefined }}><Icon /></span>
            </ChatBarButton>;
        }
    },
    onBeforeMessageSend(_, message) {
        const text = message.content;
        if (!settings.store.active || !text?.trim() || /^\s*[!/>]|https?:|www\.|[@<>\x60]|\|\||:\w+:/i.test(text)) return;
        const result = transform(text);
        if (result.length <= 2000) message.content = result;
    }
});
