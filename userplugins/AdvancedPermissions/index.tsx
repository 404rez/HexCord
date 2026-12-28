/*
 * Equicord adaptation for HexCord
 * Copyright (c) 2026 Vendicated and contributors
 * SPDX-License-Identifier: GPL-3.0-or-later
 */
import { definePluginSettings } from "@api/Settings";
import type { ReactNode } from "react";
import definePlugin, { OptionType } from "@utils/types";

const settings = definePluginSettings({
    collapse: { type: OptionType.BOOLEAN, description: "Start the simplified panel collapsed", default: true }
});

export default definePlugin({
    name: "AdvancedPermissions",
    description: "Open advanced channel permissions by default and optionally collapse the simplified card.",
    authors: [{ name: "bastih18", id: 0n }],
    tags: ["Utility", "Shortcuts"],
    settings,
    patches: [{
        find: 'id:"PrivateChannelSettingCard"',
        replacement: [
            { match: /isExpanded:\i(?=,onExpandedChange:)/, replace: "isExpanded:!0" },
            { match: /(?<=permissionUpdates:\i\}\):null,).{0,100}?roles:\i,members:\i\}\)/, replace: "$self.wrapCard($&)" }
        ]
    }],
    wrapCard(card: ReactNode) {
        if (!settings.store.collapse) return card;
        return <details>
            <summary style={{ color: "var(--text-normal)", cursor: "pointer", padding: "8px 0" }}>Simplified permissions</summary>
            {card}
        </details>;
    }
});
