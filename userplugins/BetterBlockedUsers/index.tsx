/*
 * Vencord, a Discord client mod
 * Copyright (c) 2025 Vendicated and contributors
 * SPDX-License-Identifier: GPL-3.0-or-later
 */
// HexCord adaptation of Equicord · src/equicordplugins/betterBlockedUsers/index.tsx
import definePlugin from "@utils/types";
import { Button } from "@components/Button";
import type { RenderModalProps } from "@vencord/discord-types";
import { closeModal, Modal, openModal, RelationshipStore, TextInput, UserStore, useState, useStateFromStores } from "@webpack/common";

const key = "hc-blocked-list";
export function results(query: string, ignored: boolean) {
    const ids = ignored ? RelationshipStore.getIgnoredIDs() : RelationshipStore.getBlockedIDs();
    return ids.map(id => {
        const user = UserStore.getUser(id);
        return [user?.globalName, user?.username, id].filter(Boolean).join(" · ");
    }).filter(row => row.toLowerCase().includes(query.trim().toLowerCase())).sort();
}
function List(props: RenderModalProps) {
    const [query, search] = useState("");
    const [ignored, toggle] = useState(false);
    const rows = useStateFromStores([RelationshipStore, UserStore], () => results(query,ignored));
    return <Modal {...props} size="md" title={ignored ? "Ignored accounts" : "Blocked accounts"}>
        <TextInput aria-label="Find an account" autoFocus placeholder="Search by name or ID" value={query} onChange={search}/>
        <Button onClick={() => toggle(!ignored)}>{ignored ? "Show blocked" : "Show ignored"}</Button>
        <p role="status">{rows.length} matches</p>
        {rows.map(row => <p key={row} style={{ userSelect: "text", color: "var(--text-default)", marginBlock: 10 }}>{row}</p>)}
    </Modal>;
}
function open() { openModal(props => <List {...props}/>, { modalKey: key }); }

export default definePlugin({
    name: "BetterBlockedUsers",
    description: "Search and filter the blocked and ignored lists by username, display name or ID.",
    authors: [{ name: "TheArmagan", id: 0n }, { name: "HexCord", id: 0n }],
    tags: ["Privacy", "Utility"],
    settingsAboutComponent: () => <Button onClick={open}>Find blocked or ignored accounts</Button>,
    toolboxActions: { "Find blocked or ignored accounts": open },
    stop() { closeModal(key); }
});
