// SPDX-License-Identifier: GPL-3.0-or-later
// Adapted from Equicord and Kittycord. Copyright 2024–2025 Vendicated and contributors.
import { ChatBarButton } from "@api/ChatButtons";
import { definePluginSettings } from "@api/Settings";
import definePlugin, { OptionType } from "@utils/types";
import { composer } from "../../prismdock/composer";

const settings = definePluginSettings({
    text: {
        type: OptionType.STRING,
        description: 'Your signature. Leave blank for none.',
        default: ""
    },
    prefix: {
        type: OptionType.STRING,
        description: 'Use -# for subtext, > for a quote or leave blank for plain text.',
        default: "-#"
    },
    serversOnly: {
        type: OptionType.BOOLEAN,
        description: 'Skip direct and group messages.',
        default: true
    },
    active: {
        type: OptionType.BOOLEAN,
        description: 'Include the signature. You can also toggle it in the composer.',
        default: true
    },
    showButton: {
        type: OptionType.BOOLEAN,
        description: 'Show the composer toggle.',
        default: true
    }
});

function Pen({ muted = false, ...props }: { muted?: boolean; width?: number | string; height?: number | string; }) {
    return <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor"
        strokeWidth="2" opacity={muted ? 0.5 : 1} aria-hidden="true" {...props}>
        <path d="M4 16 16 4l4 4L8 20H4zM13 7l4 4M12 20h9" />
    </svg>;
}

export default definePlugin({
    name: "Signature",
    description: "Append a custom signature to outgoing text with a quick composer toggle.",
    authors: [{ name: "HexCord", id: 0n }],
    tags: ["Chat", "Utility"],
    dependencies: ["MessageEventsAPI", "ChatInputButtonAPI"],
    settings,
    chatBarButton: {
        icon: Pen,
        render({ isMainChat }) {
            const { active, showButton } = settings.use(["active", "showButton"]);
            if (!isMainChat || !showButton) return null;
            return <ChatBarButton tooltip={active ? "Pause signature" : "Resume signature"}
                onClick={() => { settings.store.active = !active; }}>
                <Pen muted={!active} />
            </ChatBarButton>;
        }
    },
    ...composer("sign", (body, limit, guild) => {
        const { active, text, prefix, serversOnly } = settings.store;
        if (!active || !text.trim() || (serversOnly && !guild)) return body;
        const suffix = "\n" + [prefix.trim(), text.trim()].filter(Boolean).join(" ");
        if (body.endsWith(suffix) || body.length + suffix.length > limit || /@(?:everyone|here)|<@/i.test(suffix))
            return body;
        return body + suffix;
    })
});
