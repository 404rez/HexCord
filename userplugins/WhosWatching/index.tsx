/*
 * Vencord, a Discord client mod
 * Copyright (c) 2024 Vendicated and contributors
 * SPDX-License-Identifier: GPL-3.0-or-later
 */
// HexCord adaptation of Equicord WhosWatching.
import definePlugin, { OptionType } from "@utils/types";
import { definePluginSettings } from "@api/Settings";
import ErrorBoundary from "@components/ErrorBoundary";
import { openUserProfile } from "@utils/discord";
import { ApplicationStreamingStore, RelationshipStore, UserStore, useStateFromStores } from "@webpack/common";

const settings = definePluginSettings({
    expanded: { type: OptionType.BOOLEAN, default: true, description: "Expand viewer names by default" }
});
function Audience() {
    const names = useStateFromStores([ApplicationStreamingStore, UserStore, RelationshipStore], () => {
        const stream = ApplicationStreamingStore.getCurrentUserActiveStream();
        if (!stream) return null;
        return ApplicationStreamingStore.getViewerIds(stream).map(id => ({
            id, name: RelationshipStore.getNickname(id) || UserStore.getUser(id)?.username || "Unknown viewer"
        }));
    });
    if (!names) return null;
    return <details open={settings.store.expanded} style={{ maxHeight: 132, overflow: "auto", color: "var(--text-default)", fontSize: 13 }}>
        <summary>Viewers · {names.length}</summary>
        {names.map(({ id, name }) => <button key={id} style={{ color: "inherit", padding: 5 }} onClick={() => openUserProfile(id)}>{name}</button>)}
    </details>;
}
export default definePlugin({
    name: "WhosWatching",
    description: "See who is watching your current screen share below the sharing controls and in plugin settings.",
    authors: [{ name: "Fres and thororen", id: 0n }],
    tags: ["Voice"],
    settings,
    settingsAboutComponent: Audience,
    WrapperComponent({ children, ...props }) {
        return <div {...props}>{children}<ErrorBoundary noop><Audience/></ErrorBoundary></div>;
    },
    patches: [{
        find: ",setIsForceShowSharingPopout:",
        replacement: {
            match: /"div"(?=.{0,50}stream:\i,canGoLive:\i)/,
            replace: "$self.WrapperComponent"
        }
    }]
});
