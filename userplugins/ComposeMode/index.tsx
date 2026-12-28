// SPDX-License-Identifier: GPL-3.0-or-later
// Based on OpenCord / ComposeMode by x2b. Copyright 2024–2026 Vendicated and contributors.
import { ChatBarButton } from "@api/ChatButtons";
import { definePluginSettings } from "@api/Settings";
import definePlugin, { OptionType } from "@utils/types";
import { Menu } from "@webpack/common";

const settings = definePluginSettings({
    multiline: { type: OptionType.BOOLEAN, description: "Use Enter for a new line. Turn off to submit with Enter.", default: true },
    showButton: { type: OptionType.BOOLEAN, description: "Show the composer toggle.", default: true },
    showMenu: { type: OptionType.BOOLEAN, description: "Show the toggle in the editor menu.", default: true }
});

function toggle() {
    settings.store.multiline = !settings.store.multiline;
}

function Lines() {
    return <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor"
        strokeWidth="2" strokeLinecap="round" aria-hidden="true">
        <path d="M3 5h18M3 11h10M3 17h6m12-7v7h-8m3-3-3 3 3 3" />
    </svg>;
}

export default definePlugin({
    name: "ComposeMode",
    description: "Use Enter for a new line in chat. Toggle from the composer or its context menu.",
    authors: [{ name: "x2b", id: 0n }],
    tags: ["Chat", "Accessibility"],
    dependencies: ["ChatInputButtonAPI"],
    settings,
    patches: [{
        find: ".NO_SEND_MESSAGES_PERMISSION_PLACEHOLDER:",
        replacement: {
            match: /(disableEnterToSubmit:)([^,]{1,100}),/g,
            replace: "$1($self.settings.store.multiline||($2)),"
        }
    }],
    contextMenus: {
        "textarea-context"(children) {
            if (settings.store.showMenu) children.push(<Menu.MenuCheckboxItem id="hc-compose"
                label="Enter inserts a new line" checked={settings.store.multiline} action={toggle} />);
        }
    },
    chatBarButton: {
        icon: Lines,
        render({ isMainChat }) {
            const { showButton, multiline } = settings.use(["showButton", "multiline"]);
            if (!showButton || !isMainChat) return null;
            return <ChatBarButton tooltip={multiline ? "Switch to Enter to send" : "Switch to multiline typing"}
                onClick={toggle} buttonProps={{ "aria-pressed": multiline }}><Lines /></ChatBarButton>;
        }
    }
});
