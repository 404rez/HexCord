/*
 * Equicord adaptation for HexCord
 * Copyright (c) 2026 Vendicated and contributors
 * SPDX-License-Identifier: GPL-3.0-or-later
 */
import { Button } from "@components/Button";
import { findByPropsLazy } from "@webpack";
import { closeModal, GuildStore, Menu, Modal, openModal, showToast, SortedGuildStore, UserGuildSettingsStore, UserStore, useRef, useState } from "@webpack/common";
import definePlugin from "@utils/types";

const updater = findByPropsLazy("updateGuildNotificationSettings");
const modalKey = "hc-folder-alerts";
let generation = 0;
export const options = [
    { label: "Mute", patch: { muted: true } }, { label: "Unmute", patch: { muted: false } },
    { label: "All messages", patch: { message_notifications: 0 } },
    { label: "Mentions only", patch: { message_notifications: 1 } },
    { label: "Nothing", patch: { message_notifications: 2 } },
    { label: "Suppress @everyone", patch: { suppress_everyone: true } },
    { label: "Allow @everyone", patch: { suppress_everyone: false } },
    { label: "Suppress role mentions", patch: { suppress_roles: true } },
    { label: "Allow role mentions", patch: { suppress_roles: false } }
];
export function affected(ids: string[], patch: typeof options[number]["patch"]) {
    return ids.filter(id => {
        if (patch.muted != null) return UserGuildSettingsStore.isMuted(id) !== patch.muted;
        if (patch.message_notifications != null) return UserGuildSettingsStore.getMessageNotifications(id) !== patch.message_notifications;
        if (patch.suppress_everyone != null) return UserGuildSettingsStore.isSuppressEveryoneEnabled(id) !== patch.suppress_everyone;
        return UserGuildSettingsStore.isSuppressRolesEnabled(id) !== patch.suppress_roles;
    });
}
function open(folderId: number, option: typeof options[number]) {
    const ids = affected(SortedGuildStore.getGuildFolderById(folderId)?.guildIds ?? [], option.patch);
    const token = ++generation;
    const owner = UserStore.getCurrentUser()?.id;
    function Review({ close }: { close: () => void; }) {
        const [busy, lock] = useState(false);
        const running = useRef(false);
        async function apply() {
            if (running.current || !owner) return;
            running.current = true;
            lock(true);
            let sent = 0;
            try {
                for (const id of ids) {
                    if (token !== generation || owner !== UserStore.getCurrentUser()?.id) return;
                    if (!SortedGuildStore.getGuildFolderById(folderId)?.guildIds.includes(id)) continue;
                    await updater.updateGuildNotificationSettings(id, option.patch);
                    sent++;
                }
                showToast({ text: "Requested changes for " + sent + " servers." });
                close();
            } catch {
                showToast({ text: "Stopped after " + sent + " updates. Check notification settings.", variant: "critical" });
                close();
            }
        }
        return <div style={{ color: "var(--text-normal)" }}>
            <p>This changes your Discord notification settings for {ids.length} servers.</p>
            <ul>{ids.map(id => <li key={id}>{GuildStore.getGuild(id)?.name ?? id}</li>)}</ul>
            <Button disabled={!ids.length || busy} onClick={apply}>Apply · {option.label}</Button>
        </div>;
    }
    openModal(props => <Modal {...props} title="Folder notifications"><Review close={props.onClose} /></Modal>, { modalKey });
}

export default definePlugin({
    name: "FolderNotificationSettings",
    description: "Review and apply notification settings across a server folder from its context menu.",
    authors: [{ name: "rusk", id: 0n }],
    tags: ["Utility", "Servers"],
    contextMenus: {
        "guild-context"(children, { folderId }) {
            if (folderId == null) return;
            children.push(<Menu.MenuItem id="hc-folder-alerts" label="Folder notifications">
                {options.map((option, i) => <Menu.MenuItem key={i} id={"hc-alert-option-" + i} label={option.label} action={() => open(folderId, option)} />)}
            </Menu.MenuItem>);
        }
    },
    stop() { generation++; closeModal(modalKey); }
});
