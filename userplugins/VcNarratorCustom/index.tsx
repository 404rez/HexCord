/*
 * Vencord, a Discord client mod
 * Copyright (c) 2026 Vendicated and contributors
 * SPDX-License-Identifier: GPL-3.0-or-later
 */
// HexCord adaptation of TestCord VcNarratorCustom.
import definePlugin, { OptionType } from "@utils/types";
import { Button } from "@components/Button";
import { closeModal, openModal, Modal, TextInput, useState, Menu, MediaEngineStore, RelationshipStore, SelectedChannelStore, UserStore, showToast } from "@webpack/common";
import { definePluginSettings } from "@api/Settings";
import { isPluginEnabled } from "@api/PluginManager";
type Profile = { alias?: string; join?: string; leave?: string; silent?: boolean; };
const settings = definePluginSettings({
    profiles: { type: OptionType.CUSTOM, default: {} as Record<string, Profile> },
    volume: { type: OptionType.SLIDER, markers: [5, 10, 25, 50, 75, 100], default: 25, description: "Clip and narration volume" },
    rate: { type: OptionType.SLIDER, markers: [0.75, 1, 1.25, 1.5, 2], default: 1, description: "Narration speed" },
    customOnly: { type: OptionType.BOOLEAN, default: false, description: "Only announce people you have customized in their context menu" }
});
let audio: HTMLAudioElement | undefined, reader: FileReader | undefined, last = 0;
function save(id: string, value: Profile) {
    settings.store.profiles = { ...settings.store.profiles, [id]: { ...settings.store.profiles[id], ...value } };
}
function choose(id: string, kind: "join" | "leave") {
    const input = document.createElement("input");
    input.type = "file";
    input.accept = "audio/mpeg,audio/ogg,audio/wav";
    input.onchange = () => {
        const f = input.files?.[0];
        if (!f) return;
        if (!/^audio\/(mpeg|wav|ogg)$/.test(f.type) || f.size > 65536) return showToast({ text: "Choose an MP3, WAV or Ogg up to 64 KB" });
        reader?.abort();
        const handle = reader = new FileReader();
        handle.onload = () => save(id, { [kind]: String(handle.result) });
        handle.onerror = () => showToast({ text: "Could not read the file" });
        handle.readAsDataURL(f);
    };
    input.click();
}
const key = "hc-narrator-alias";
function Alias({ id, initial, props }: { id: string; initial: string; props: any; }) {
    const [alias, edit] = useState(initial);
    return <Modal {...props} title="Spoken name" size="sm">
        <TextInput value={alias} onChange={edit} placeholder="Spoken name"/>
        <Button onClick={() => { save(id, { alias: alias.slice(0, 40).trim() }); closeModal(key); }}>Save name</Button>
    </Modal>;
}
function menu(items: any[], { user }: any) {
    if (!user || user.id === UserStore.getCurrentUser()?.id) return;
    const id = user.id;
    const profile = settings.store.profiles[id];
    items.push(<Menu.MenuItem id="hc-narrator-custom" label="Caller announcements">
        <Menu.MenuItem id="hc-narrator-alias" label="Set spoken name" action={() => {
            openModal(props => <Alias props={props} id={id} initial={profile?.alias ?? user.username}/>, { modalKey: key });
        }}/>
        <Menu.MenuItem id="hc-narrator-join" label="Choose arrival clip" action={() => choose(id, "join")}/>
        <Menu.MenuItem id="hc-narrator-leave" label="Choose departure clip" action={() => choose(id, "leave")}/>
        <Menu.MenuCheckboxItem id="hc-narrator-silent" label="Skip this caller" checked={!!profile?.silent} action={() => save(id, { silent: !profile?.silent })}/>
        <Menu.MenuItem id="hc-narrator-clear" label="Reset caller" action={() => {
            const copy = { ...settings.store.profiles };
            delete copy[id];
            settings.store.profiles = copy;
        }}/>
    </Menu.MenuItem>);
}
function announce(id: string, kind: "join" | "leave") {
    const { profiles, customOnly, rate, volume } = settings.store, profile = profiles[id];
    if (profile?.silent || (!profile && customOnly) || RelationshipStore.isBlocked(id) || Date.now() - last < 750) return;
    last = Date.now();
    const clip = profile?.[kind];
    if (clip?.startsWith("data:audio/")) {
        audio?.pause();
        audio = new Audio(clip);
        audio.volume = volume / 100;
        audio.play().catch(() => showToast({ text: "Could not play caller sound" }));
        return;
    }
    const name = profile?.alias || UserStore.getUser(id)?.username;
    if (!name || isPluginEnabled("VcNarrator") || !window.speechSynthesis || speechSynthesis.speaking || speechSynthesis.pending) return;
    const voice = speechSynthesis.getVoices().find(v => v.localService && v.lang.startsWith("en"));
    if (!voice) return;
    const cue = new SpeechSynthesisUtterance(name + (kind === "join" ? " joined" : " left"));
    cue.voice = voice;
    cue.rate = rate;
    cue.volume = volume / 100;
    speechSynthesis.speak(cue);
}

export default definePlugin({
    name: "VcNarratorCustom",
    description: "Assign local voice aliases and custom arrival or departure clips to callers. Reads their names with installed voices only.",
    authors: [{ name: "Ven, Nyako, Loukios, examplegit and qdnx", id: 0n }, { name: "HexCord", id: 0n }],
    tags: ["Voice"],
    settings,
    contextMenus: { "user-context": menu },
    flux: { VOICE_STATE_UPDATES({ voiceStates }) {
        const room = SelectedChannelStore.getVoiceChannelId();
        if (!room || MediaEngineStore.isSelfDeaf() || voiceStates.length > 4) return;
        for (const { userId, channelId, oldChannelId } of voiceStates) {
            if (userId === UserStore.getCurrentUser()?.id || channelId === oldChannelId) continue;
            if (channelId === room) announce(userId, "join");
            else if (oldChannelId === room) announce(userId, "leave");
        }
    } },
    stop() { closeModal(key); audio?.pause(); audio = undefined; reader?.abort(); reader = undefined; last = 0; }
});
