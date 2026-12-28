// SPDX-License-Identifier: GPL-3.0-or-later
// Adapted from Nightcord / CopyProfileId. Copyright (c) 2026 Vendicated and contributors.
import { copyWithToast } from "@utils/discord";
import definePlugin from "@utils/types";
import { React, showToast } from "@webpack/common";

export default definePlugin({
    name: "CopyProfileId",
    description: "Copy a numeric user ID with the ID button in the profile badge row.",
    authors: [{ name: "Nightcord", id: 1539701501679894678n }],
    tags: ["Utility"],
    dependencies: ["BadgeAPI"],
    userProfileBadge: {
        id: "hc-copy-id",
        key: "hc-copy-id",
        shouldShow: ({ userId }) => /^\d{17,20}$/.test(userId),
        component: ({ userId }) => <button type="button" title="Copy user ID" aria-label="Copy user ID"
            style={{ color: "var(--text-normal)", background: "transparent", fontSize: 12, fontWeight: 700, paddingInline: 4 }}
            onClick={event => {
                event.stopPropagation();
                void copyWithToast(userId).catch(() => showToast({ text: "Clipboard unavailable", variant: "critical" }));
            }}>ID</button>
    }
});
