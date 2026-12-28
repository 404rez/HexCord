/*
 * Vencord, a Discord client mod
 * Copyright (c) 2026 Vendicated and contributors
 * SPDX-License-Identifier: GPL-3.0-or-later
 */
// HexCord adaptation of Illegalcord SoundPad.
import definePlugin, { OptionType } from "@utils/types";
import { showToast, useState, openModal, closeModal, Modal } from "@webpack/common";
import { definePluginSettings } from "@api/Settings";
import { Button } from "@components/Button";
const key = "hc-soundpad";
const settings = definePluginSettings({
    volume: { type: OptionType.SLIDER, description: "Output volume", markers: [5, 15, 25, 50, 75, 100], default: 25 }
});
let current: HTMLAudioElement | undefined, url: string | undefined;
let files: File[] = [];
function stop() {
    current?.pause();
    current?.removeAttribute("src");
    current = undefined;
    if (url) URL.revokeObjectURL(url);
    url = undefined;
}
async function play(file: File, output: string) {
    stop();
    url = URL.createObjectURL(file);
    const audio = current = new Audio(url);
    audio.volume = settings.store.volume / 100;
    audio.onended = () => { if (audio === current) stop(); };
    try {
        if (output) await audio.setSinkId(output);
        if (audio === current) await audio.play();
    } catch {
        if (current !== audio) return;
        stop();
        showToast({ text: "Cannot play this clip on the selected output." });
    }
}
function Pad() {
    const [clips, update] = useState(files);
    const [output, select] = useState("");
    const [devices, setDevices] = useState<MediaDeviceInfo[]>([]);
    return <div style={{ display: "grid", gap: 8, maxHeight: "55vh", overflow: "auto" }}>
        <label>Session clips, up to 10 MB each <input type="file" multiple accept="audio/*" onChange={e => {
            files = Array.from(e.currentTarget.files ?? []).filter(f => f.type.startsWith("audio/") && f.size <= 10_000_000).slice(0, 20);
            update(files);
        }}/></label>
        <Button onClick={async () => {
            try { setDevices((await navigator.mediaDevices.enumerateDevices()).filter(d => d.kind === "audiooutput" && d.deviceId)); }
            catch { showToast({ text: "Output devices unavailable." }); }
        }}>List outputs</Button>
        <details><summary>Output · {devices.find(d => d.deviceId === output)?.label || "Default"}</summary>
            <Button onClick={() => select("")}>Default</Button>
            {devices.map((d, i) => <Button key={d.deviceId} onClick={() => select(d.deviceId)}>{d.label || "Output " + (i + 1)}</Button>)}
        </details>
        {clips.map((f, i) => <Button key={i} onClick={() => play(f, output)}>{f.name}</Button>)}
        <Button onClick={stop}>Stop playback</Button>
    </div>;
}
function open() { openModal(props => <Modal {...props} title="Sound pad" size="md"><Pad/></Modal>, { modalKey: key }); }

export default definePlugin({
    name: "SoundPad",
    description: "Load local audio clips and play them to a selected audio output, including an installed virtual cable.",
    authors: [{ name: "irritably", id: 0n }, { name: "HexCord", id: 0n }],
    tags: ["Voice"],
    settings,
    settingsAboutComponent: () => <Button onClick={open}>Open sound pad</Button>,
    toolboxActions: { "Sound pad": open, "Stop sound pad": stop },
    stop() { closeModal(key); stop(); files = []; }
});
