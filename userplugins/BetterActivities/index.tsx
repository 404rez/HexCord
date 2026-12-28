// HexCord adaptation of TestCord · src/equicordplugins/betterActivities/index.tsx
/*
 * Vencord, a Discord client mod
 * Copyright (c) 2024 Vendicated and contributors
 * SPDX-License-Identifier: GPL-3.0-or-later
 */
import definePlugin, { OptionType } from "@utils/types";
import { definePluginSettings } from "@api/Settings";
import { PresenceStore, useStateFromStores } from "@webpack/common";
const settings = definePluginSettings({
    limit: { type: OptionType.NUMBER, min: 1, max: 6, default: 3, description: "Maximum simultaneous activities" },
    names: { type: OptionType.BOOLEAN, default: false, description: "Show activity names next to icons" },
    custom: { type: OptionType.BOOLEAN, default: false, description: "Include custom statuses" }
});
function Activities({ id }: { id: string; }) {
    const rows = useStateFromStores([PresenceStore], () => PresenceStore.getActivities(id));
    const { names, limit, custom } = settings.use(["names","limit","custom"]);
    return <span style={{ display: "inline-flex", maxWidth: 105, overflow: "hidden", gap: 4 }}>
        {rows.filter(a => custom || a.type !== 4).slice(0, limit).map((a,i) =>
            <span key={i} title={[a.name, a.details, a.state].filter(Boolean).join(" · ")}
                style={{ whiteSpace: "nowrap", textOverflow: "ellipsis", overflow: "hidden" }}>
                {["🎮","◉","♫","▶","💬","🏆"][a.type] ?? "•"}{names && a.name}
            </span>)}
    </span>;
}

export default definePlugin({
    name: "BetterActivities",
    description: "Show activity icons and details in member rows with a configurable display limit.",
    authors: [{ name: "D3SOX, Arjix, AutumnVN and thororen", id: 0n }, { name: "HexCord", id: 0n }],
    tags: ["Activity"],
    settings,
    dependencies: ["MemberListDecoratorsAPI"],
    renderMemberListDecorator: ({ user }) => user ? <Activities id={user.id}/> : null
});
