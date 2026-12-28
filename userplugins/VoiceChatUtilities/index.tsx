/*
 * Vencord, a Discord client mod
 * Copyright (c) 2024 Vendicated and contributors
 * SPDX-License-Identifier: GPL-3.0-or-later
 */
// HexCord adaptation of Equicord VoiceChatUtilities.
import definePlugin, { OptionType } from "@utils/types";
import { Menu, MediaEngineStore, UserStore, VoiceStateStore, SelectedChannelStore, RelationshipStore, useState, useStateFromStores, Modal, openModal, closeModal, showToast } from "@webpack/common";
import { findByPropsLazy } from "@webpack";
import { Button } from "@components/Button";
import { isPluginEnabled } from "@api/PluginManager";
import { insertTextIntoChatInputBox } from "@utils/discord";
import type { RenderModalProps } from "@vencord/discord-types";
const key = "hc-caller-tools";
const actions = findByPropsLazy("toggleLocalMute", "setLocalVolume");
const changed = new Set<string>();
function restore() {
    for (const id of changed) if (MediaEngineStore.isLocalMute(id)) actions.toggleLocalMute(id);
    changed.clear();
}
function reset() { closeModal(key); restore(); }
function participants(id: string) {
    if (SelectedChannelStore.getVoiceChannelId() !== id) return [];
    return Object.values(VoiceStateStore.getVoiceStatesForChannel(id) ?? {})
        .map(row => row.userId)
        .filter(user => user !== UserStore.getCurrentUser()?.id && !RelationshipStore.isBlocked(user) && !RelationshipStore.isIgnored?.(user));
}
function Tools({ id, props }: { id: string; props: RenderModalProps; }) {
    const [selected, select] = useState<string[]>([]);
    const rows = useStateFromStores([UserStore, RelationshipStore, VoiceStateStore, SelectedChannelStore, MediaEngineStore],
        () => participants(id).map(user => ({ user, name: UserStore.getUser(user)?.username, muted: MediaEngineStore.isLocalMute(user) })), [id]);
    const targets = () => participants(id).filter(user => selected.includes(user));
    function mute() {
        if (isPluginEnabled("GlobalVoiceMute")) return showToast({ text: "Turn off GlobalVoiceMute first" });
        for (const user of targets()) {
            if (MediaEngineStore.isLocalMute(user)) continue;
            actions.toggleLocalMute(user);
            changed.add(user);
        }
    }
    function draft() {
        const users = targets();
        if (!users.length || users.length > 5) return;
        closeModal(key);
        insertTextIntoChatInputBox(users.map(user => "<@" + user + ">").join(" ") + " ");
    }
    return <Modal {...props} title="Caller tools" size="md">
        <div style={{ maxHeight: "45vh", overflow: "auto" }}>
            {!rows.length && "No other callers"}
            {rows.map(({ user, name, muted }) => <label key={user} style={{ display: "block", paddingBlock: 8 }}>
                <input type="checkbox" checked={selected.includes(user)} onChange={() =>
                    select(selected.includes(user) ? selected.filter(v => v !== user) : [...selected, user])}/>
                {name || user}{muted ? " · Muted locally" : ""}
            </label>)}
        </div>
        <div style={{ display: "flex", flexWrap: "wrap", gap: 8 }}>
            <Button disabled={!selected.length} onClick={mute}>Mute locally</Button>
            <Button variant="secondary" onClick={restore}>Undo local mutes</Button>
            <Button variant="secondary" disabled={!selected.length || selected.length > 5} onClick={draft}>Draft mentions (up to 5)</Button>
        </div>
    </Modal>;
}

export default definePlugin({
    name: "VoiceChatUtilities",
    description: "Open a caller checklist from your current voice channel menu. Mute selected people locally, undo those mutes or draft a small group mention.",
    authors: [{ name: "dutake, D3SOX and nickwoah", id: 0n }, { name: "HexCord", id: 0n }],
    tags: ["Voice"],
    contextMenus: { "channel-context"(items, { channel }) {
        if (channel?.id && channel.id === SelectedChannelStore.getVoiceChannelId()) items.push(
            <Menu.MenuItem id="hc-caller-tools" label="Caller tools" action={() =>
                openModal(props => <Tools props={props} id={channel.id}/>, { modalKey: key })}/>
        );
    } },
    flux: {
        VOICE_CHANNEL_SELECT: reset, LOGOUT: reset,
        VOICE_STATE_UPDATES({ voiceStates }) {
            const room = SelectedChannelStore.getVoiceChannelId();
            for (const state of voiceStates) if (state.channelId !== room && changed.delete(state.userId) && MediaEngineStore.isLocalMute(state.userId))
                actions.toggleLocalMute(state.userId);
        }
    },
    stop: reset
});
