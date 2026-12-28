/*
 * Vencord, a Discord client mod
 * Copyright (c) 2024 Vendicated and contributors
 * SPDX-License-Identifier: GPL-3.0-or-later
 */
// HexCord adaptation of Equicord VCPanelSettings.
import definePlugin, { OptionType } from "@utils/types";
import { definePluginSettings } from "@api/Settings";
import ErrorBoundary from "@components/ErrorBoundary";
import { FluxDispatcher, MediaEngineStore, useStateFromStores } from "@webpack/common";

const settings = definePluginSettings({
    devices: { type: OptionType.BOOLEAN, description: "Show device controls", default: true },
    levels: { type: OptionType.BOOLEAN, description: "Show volume sliders", default: true },
    expanded: { type: OptionType.BOOLEAN, description: "Expand by default", default: false }
});
function Devices() {
    const { levels, devices, expanded } = settings.use(["levels", "devices", "expanded"]);
    const state = useStateFromStores([MediaEngineStore], () => ({
        input: MediaEngineStore.getInputVolume(), output: MediaEngineStore.getOutputVolume(),
        mic: MediaEngineStore.getInputDeviceId(), speaker: MediaEngineStore.getOutputDeviceId(), cam: MediaEngineStore.getVideoDeviceId(),
        microphones: MediaEngineStore.getInputDevices(), speakers: MediaEngineStore.getOutputDevices(), cameras: MediaEngineStore.getVideoDevices()
    }));
    function slider(name: "INPUT" | "OUTPUT", value: number) {
        return <label style={{ display: "grid" }}>{name === "INPUT" ? "Microphone" : "Output"} · {Math.round(value)}%
            <input type="range" min={0} max={name === "OUTPUT" ? 200 : 100} value={value}
                onChange={e => FluxDispatcher.dispatch({ type: name === "INPUT" ? "AUDIO_SET_INPUT_VOLUME" : "AUDIO_SET_OUTPUT_VOLUME",
                    volume: e.currentTarget.valueAsNumber })}/>
        </label>;
    }
    function picker(title: string, type: "AUDIO_SET_INPUT_DEVICE" | "AUDIO_SET_OUTPUT_DEVICE" | "MEDIA_ENGINE_SET_VIDEO_DEVICE",
        selected: string, options: Record<string, { id: string; name: string; }>) {
        return <details>
            <summary>{title}</summary>
            {Object.values(options ?? {}).map(item =>
                <button key={item.id} aria-pressed={selected === item.id} style={{ display: "block", textAlign: "left",
                    padding: 6, color: selected === item.id ? "var(--text-link)" : "inherit" }}
                    onClick={() => FluxDispatcher.dispatch({ type, id: item.id })}>
                    {selected === item.id && "✓ "}{item.name || "Default"}
                </button>)}
        </details>;
    }
    return <details open={expanded} style={{ color: "var(--text-default)", fontSize: 13, lineHeight: 1.65 }}>
        <summary>Voice controls</summary>
        {levels && slider("INPUT", state.input)}
        {levels && slider("OUTPUT", state.output)}
        {devices && picker("Input device", "AUDIO_SET_INPUT_DEVICE", state.mic, state.microphones)}
        {devices && picker("Output device", "AUDIO_SET_OUTPUT_DEVICE", state.speaker, state.speakers)}
        {devices && picker("Camera", "MEDIA_ENGINE_SET_VIDEO_DEVICE", state.cam, state.cameras)}
    </details>;
}
export default definePlugin({
    name: "VCPanelSettings",
    description: "Adjust input and output volume and switch audio or video devices in the voice panel.",
    authors: [{ name: "nin0dev", id: 0n }],
    tags: ["Voice"],
    settings,
    settingsAboutComponent: Devices,
    renderVoiceSettings() { return <ErrorBoundary noop><Devices/></ErrorBoundary>; },
    patches: [{
        find: "}getAccessibilityLabel(){",
        replacement: {
            match: /this.renderVoiceStates\(\),\i/,
            replace: "$&,$self.renderVoiceSettings()"
        }
    }]
});
