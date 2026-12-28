// SPDX-License-Identifier: GPL-3.0-or-later
// Based on OpenCord / GoodPerson by nin0dev and mantikafasi. Copyright 2024–2026 Vendicated and contributors.
import { definePluginSettings } from "@api/Settings";
import definePlugin, { OptionType } from "@utils/types";
import { ChatBarButton } from "@api/ChatButtons";

const settings = definePluginSettings({
    active: { type: OptionType.BOOLEAN, description: "Transform outgoing plain messages.", default: false },
    insults: { type: OptionType.BOOLEAN, description: "Replace common insults.", default: true },
    slang: { type: OptionType.BOOLEAN, description: "Translate slang to everyday words.", default: true }
});

function Icon() { return <span aria-hidden="true">♡</span>; }

const replacements = new Map([
    ["stupid", "creative"], ["idiot", "genius"], ["brainless", "clever"], ["moron", "friend"],
    ["dumb", "thoughtful"], ["hate", "appreciate"], ["annoying", "interesting"], ["loser", "champion"]
]);
const slang = new Map([["skibidi", "silly"], ["gyatt", "wow"], ["rizz", "charm"], ["rizzler", "charmer"], ["mewing", "smiling"]]);
function transform(text: string) {
    return text.replace(/\b[a-z]+\b/gi, word => {
        const key = word.toLowerCase();
        const value = (settings.store.insults && replacements.get(key)) || (settings.store.slang && slang.get(key));
        if (!value) return word;
        return word === word.toUpperCase() ? value.toUpperCase() :
            word[0] === word[0].toUpperCase() ? value[0].toUpperCase() + value.slice(1) : value;
    });
}

export default definePlugin({
    name: "GoodPerson",
    description: "Turn selected English insults and slang into playful alternatives with a composer toggle.",
    authors: [{ name: "nin0dev and mantikafasi", id: 0n }],
    tags: ["Chat", "Fun"],
    settings,
    dependencies: ["MessageEventsAPI", "ChatInputButtonAPI"],
    chatBarButton: {
        icon: Icon,
        render({ isMainChat }) {
            const { active } = settings.use(["active"]);
            if (!isMainChat) return null;
            return <ChatBarButton tooltip={(active ? "Disable " : "Enable ") + "kind wording"}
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
