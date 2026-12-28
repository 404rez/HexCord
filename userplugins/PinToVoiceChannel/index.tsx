// HexCord port of TestCord / src/testcordplugins/rznoone/index.tsx
/*
 * Vencord, a Discord client mod
 * Copyright (c) 2024 Vendicated and contributors
 * SPDX-License-Identifier: GPL-3.0-or-later
 */
import definePlugin, { OptionType } from "@utils/types";
import { definePluginSettings } from "@api/Settings";
import { findByPropsLazy } from "@webpack";
import { showNotification } from "@api/Notifications";
import { ChannelStore, Menu, PermissionStore, PermissionsBits, UserStore, showToast } from "@webpack/common";

const actions = findByPropsLazy("selectVoiceChannel", "selectChannel");
let pin: string | undefined, owner: string | undefined;
const settings = definePluginSettings({
    notify: { type: OptionType.BOOLEAN, default: true, description: "Offer a shortcut after leaving the pinned channel" }
});
function clear() { owner = pin = undefined; }
export function accessible(id: string) {
    const c = ChannelStore.getChannel(id);
    return c?.type === 2 && !!c.guild_id && !c.isNSFW() &&
        PermissionStore.can(PermissionsBits.VIEW_CHANNEL, c) && PermissionStore.can(PermissionsBits.CONNECT, c);
}
function join(id = pin) {
    if (!id || id !== pin || !owner || owner !== UserStore.getCurrentUser()?.id || !accessible(id))
        return showToast({ text: "Pin an accessible voice room from its context menu." });
    actions.selectVoiceChannel(id);
}

export default definePlugin({
    name: "PinToVoiceChannel",
    description: "Pin a voice channel and get a return shortcut on a move or disconnect. Joining requires a click.",
    authors: [{ name: "SirPhantom89", id: 0n }, { name: "HexCord", id: 0n }],
    tags: ["Voice"],
    settings,
    contextMenus: { "channel-context"(items, { channel }) {
        if (!channel || !accessible(channel.id)) return;
        const id = channel.id;
        items.push(<Menu.MenuCheckboxItem id="hc-pin-voice" label="Pin voice channel" checked={id === pin}
            action={() => {
                if (id === pin) return clear();
                owner = UserStore.getCurrentUser()?.id;
                pin = id;
            }}/>);
    } },
    toolboxActions: { "Join pinned voice channel": () => join(), "Clear voice pin": clear },
    flux: {
        LOGOUT: clear,
        VOICE_STATE_UPDATES({ voiceStates }) {
            const id = pin;
            if (!id || !settings.store.notify || !voiceStates?.some((v: any) => v.userId === owner &&
                v.oldChannelId === id && v.channelId !== id)) return;
            showNotification({ title: "Left pinned room", body: "Click to return if the room is accessible.",
                noPersist: true, onClick: () => join(id) });
        }
    },
    stop: clear
});
