// SPDX-License-Identifier: GPL-3.0-or-later
// Based on Equicord / Ingtoninator by zyqunix and BioTomateDE. Copyright 2024–2026 Vendicated and contributors.
import { ChatBarButton } from "@api/ChatButtons";
import { definePluginSettings } from "@api/Settings";
import definePlugin, { OptionType } from "@utils/types";

const settings = definePluginSettings({
    active: { type: OptionType.BOOLEAN, description: "Apply to outgoing prose.", default: true },
    showButton: { type: OptionType.BOOLEAN, description: "Show the composer toggle.", default: true }
});

function Icon() {
    return <span aria-hidden="true">+ing</span>;
}

export default definePlugin({
    name: "Ingtoninator",
    description: "Add an ington ending to one random eligible word with a composer toggle.",
    authors: [{ name: "zyqunix and BioTomateDE", id: 0n }],
    tags: ["Chat", "Fun"],
    settings,
    dependencies: ["ChatInputButtonAPI", "MessageEventsAPI"],
    chatBarButton: {
        icon: Icon,
        render({ isMainChat }) {
            const { active, showButton } = settings.use(["active", "showButton"]);
            return isMainChat && showButton ? <ChatBarButton tooltip={active ? "Pause Ingtoninator" : "Resume Ingtoninator"}
                onClick={() => { settings.store.active = !active; }}><Icon /></ChatBarButton> : null;
        }
    },
    onBeforeMessageSend(_, message) {
        const text = message.content;
        if (!text || !settings.store.active || text.length > 1994 || /[<@:\x60/\\]|www\.|\n|https?/i.test(text)) return;
        const words = Array.from(text.matchAll(/\b[a-z]+\b/gi)).filter(([s]) => !/(?:^i|ington|[aeouy])$/i.test(s));
        if (!words.length) return;
        const match = words[Math.floor(Math.random() * words.length)];
        const word = match[0];
        const at = match.index! + word.length;
        const existing = word.match(/(?:ingto|ingt|ing|in|i)$/i)?.[0].length ?? 0;
        const suffix = "ington".slice(existing);
        message.content = text.slice(0, at) + (word === word.toUpperCase() ? suffix.toUpperCase() : suffix) + text.slice(at);
    }
});
