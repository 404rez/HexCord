/*
 * Vencord, a Discord client mod
 * Copyright (c) 2026 Vendicated and contributors
 * SPDX-License-Identifier: GPL-3.0-or-later
 */
// HexCord adaptation of Esharq DynamicIslande.
import definePlugin, { OptionType } from "@utils/types";
import { MediaEngineStore, SelectedChannelStore, ApplicationStreamingStore, VoiceStateStore, ChannelStore, FluxDispatcher } from "@webpack/common";
import { definePluginSettings } from "@api/Settings";
import { findByPropsLazy } from "@webpack";
const actions = findByPropsLazy("toggleSelfMute", "toggleSelfDeaf");
const channels = findByPropsLazy("selectVoiceChannel", "selectChannel");
const settings = definePluginSettings({
    participants: { type: OptionType.BOOLEAN, description: "Show number of participants", default: true, onChange: render },
    stopSharing: { type: OptionType.BOOLEAN, description: "Show stop sharing button", default: true, onChange: render }
});
let bar: HTMLElement | undefined, timer: ReturnType<typeof setInterval> | undefined;
let started = 0;
const stores = () => [SelectedChannelStore, VoiceStateStore, ApplicationStreamingStore, MediaEngineStore];
function control(label: string, action: () => void) {
    const button = document.createElement("button");
    button.textContent = label;
    button.style.cssText = "color:inherit;padding:5px;border-radius:4px;background:var(--background-mod-subtle)";
    button.onclick = action;
    return button;
}
function render() {
    if (!bar) return;
    const id = SelectedChannelStore.getVoiceChannelId();
    const stream = ApplicationStreamingStore.getCurrentUserActiveStream();
    if (!stream || !id) { started = 0; clearInterval(timer); timer = undefined; }
    bar.hidden = !id;
    if (!id) { bar.replaceChildren(); return; }
    const muted = MediaEngineStore.isSelfMute(), deaf = MediaEngineStore.isSelfDeaf();
    const label = (ChannelStore.getChannel(id)?.name || "Call") +
        (settings.store.participants ? " · " + Object.keys(VoiceStateStore.getVoiceStatesForChannel(id) ?? {}).length : "");
    const signature = [id, label, muted, deaf, !!stream, settings.store.stopSharing].join("|");
    if (bar.dataset.signature === signature && bar.childElementCount) return;
    bar.dataset.signature = signature;
    bar.replaceChildren(label,
        control(muted ? "Unmute" : "Mute", () => actions.toggleSelfMute()),
        control(deaf ? "Undeafen" : "Deafen", () => actions.toggleSelfDeaf()),
        control("Leave", () => channels.selectVoiceChannel(null)));
    if (stream) {
        started ||= Date.now();
        const text = document.createElement("span");
        const tick = () => { text.textContent = "Live · " + Math.floor((Date.now() - started) / 1000) + "s"; };
        tick();
        clearInterval(timer);
        timer = setInterval(tick, 1000);
        bar.append(text);
        if (settings.store.stopSharing) bar.append(control("Stop sharing", () => {
            const current = ApplicationStreamingStore.getCurrentUserActiveStream();
            if (!current) return;
            const prefix = current.guildId ? "guild:" + current.guildId : "call";
            FluxDispatcher.dispatch({ type: "STREAM_STOP", streamKey: [prefix, current.channelId, current.ownerId].join(":"), appContext: "APP" });
        }));
    }
}

export default definePlugin({
    name: "DynamicIslande",
    description: "Keep a compact call controller at the top of Discord with mute, deafen, disconnect, participant count and stream timer.",
    authors: [{ name: "irritably", id: 0n }, { name: "HexCord", id: 0n }],
    tags: ["Voice"],
    settings,
    start() {
        bar ??= document.createElement("aside");
        bar.setAttribute("aria-label", "Call controls");
        bar.style.cssText = "position:fixed;top:36px;left:50%;transform:translateX(-50%);z-index:101;color:var(--text-default);background:var(--background-surface-high,#202124);border-radius:16px;padding:5px 12px;font-size:13px;max-width:90vw";
        document.body.append(bar);
        for (const store of stores()) store.addChangeListener(render);
        render();
    },
    stop() {
        for (const store of stores()) store.removeChangeListener(render);
        clearInterval(timer);
        timer = undefined;
        started = 0;
        bar?.remove();
        bar = undefined;
    }
});
