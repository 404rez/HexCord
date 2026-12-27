/*
 * Endcord, a Discord client mod
 * Copyright (c) 2026 Vendicated and contributors
 * SPDX-License-Identifier: GPL-3.0-or-later
 */

// Adapted for PrismDock from Endcord by 404rez with Codex.
import { addMessageAccessory, removeMessageAccessory } from "@api/MessageAccessories";
import definePlugin from "@utils/types";
import { Text } from "@components/Text";

function WordCount({ messageContent }: { messageContent: string; }) {
    const words = messageContent.match(/\S+/gu)?.length ?? 0;
    if (words <= 5) return null;
    const characters = Array.from(messageContent).length;

    return (
        <div>
            <Text
                size="xs"
                style={{ color: "var(--text-muted)" }}
            >
                {words} words, {characters} characters
            </Text>
        </div>
    );
}

export default definePlugin({
    name: "WordCount",
    description: "PrismDock · Counts words and Unicode code points on messages over five words",
    tags: ["Chat", "Utility"],
    authors: [{ name: "rootpoi, kraethis and ewlle", id: 0n }],
    dependencies: ["MessageAccessoriesAPI"],
    start() {
        addMessageAccessory("word-count", (props: { message?: { content?: string; }; }) => (
            <WordCount messageContent={props.message?.content ?? ""} />
        ), 2);
    },
    stop() {
        removeMessageAccessory("word-count");
    }
});
