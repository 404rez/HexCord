/*
 * Vencord, a Discord client mod
 * Copyright (c) 2024 Vendicated and contributors
 * SPDX-License-Identifier: GPL-3.0-or-later
 */
// HexCord adaptation of Equicord ExitSounds.
import definePlugin, { OptionType } from "@utils/types";
import { ChannelStore, Menu, MediaEngineStore, PermissionStore, PermissionsBits, RestAPI, SelectedChannelStore, showToast } from "@webpack/common";
import { definePluginSettings } from "@api/Settings";
import { findByPropsLazy } from "@webpack";
const settings = definePluginSettings({
    guild: { type: OptionType.STRING, default: "", description: "Sound’s server ID" },
    sound: { type: OptionType.STRING, default: "", description: "Sound ID" }
});
const actions = findByPropsLazy("selectVoiceChannel", "selectChannel");
let busy = false, generation = 0;
async function leave() {
    if (busy) return;
    const { guild, sound } = settings.store;
    const id = SelectedChannelStore.getVoiceChannelId(), room = id && ChannelStore.getChannel(id);
    if (!room || guild !== room.guild_id || !/^\d{15,22}$/.test(sound) || MediaEngineStore.isSelfDeaf() ||
        !PermissionStore.can(PermissionsBits.USE_SOUNDBOARD, room)) {
        return showToast({ text: "Choose an allowed sound from this server and undeafen first" });
    }
    const token = generation;
    busy = true;
    try {
        await RestAPI.post({ url: "/channels/" + id + "/send-soundboard-sound", body: { sound_id: sound, source_guild_id: guild } });
        if (generation === token && SelectedChannelStore.getVoiceChannelId() === id) actions.selectVoiceChannel(null);
    } catch { showToast({ text: "Exit sound unavailable. Leave normally to disconnect." }); }
    finally { busy = false; }
}

export default definePlugin({
    name: "ExitSounds",
    description: "Set an exit cue from a server sound’s context menu, then use Leave with sound in the toolbox to play it and disconnect.",
    authors: [{ name: "prism", id: 0n }, { name: "HexCord", id: 0n }],
    tags: ["Voice"],
    settings,
    contextMenus: { "sound-button-context"(items, { sound }) {
        if (sound?.guildId && sound?.soundId) items.push(<Menu.MenuItem id="hc-exit-cue" label="Set as exit sound"
            action={() => { settings.store.guild = sound.guildId; settings.store.sound = sound.soundId; }}/>);
    } },
    toolboxActions: { "Leave with sound": leave },
    flux: { VOICE_CHANNEL_SELECT() { generation++; } },
    stop() { generation++; }
});
