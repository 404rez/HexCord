/*
 * Vencord, a Discord client mod
 * Copyright (c) 2026 Vendicated and contributors
 * SPDX-License-Identifier: GPL-3.0-or-later
 */
import { ChatBarButton } from "@api/ChatButtons";
import { PluginsIcon } from "@components/Icons";
import definePlugin from "@utils/types";
import { SettingsRouter } from "@webpack/common";

export default definePlugin({
    name: "PluginsShortcutButton",
    description: "Open HexCord plugins directly from the chat composer.",
    authors: [{ name: "szcx404 (TestCord)", id: 0n }],
    tags: ["Shortcuts", "Utility"],
    dependencies: ["ChatInputButtonAPI"],
    chatBarButton: {
        icon: PluginsIcon,
        render: ({ isMainChat }) => isMainChat ? (
            <ChatBarButton tooltip="HexCord plugins" onClick={() => SettingsRouter.openUserSettings("vencord_plugins_panel")}>
                <PluginsIcon width={20} height={20} />
            </ChatBarButton>
        ) : null
    }
});
