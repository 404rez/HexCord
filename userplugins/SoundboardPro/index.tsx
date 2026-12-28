/*
 * Vencord, a Discord client mod
 * Copyright (c) 2026 Vendicated and contributors
 * SPDX-License-Identifier: GPL-3.0-or-later
 */
// HexCord adaptation of TestCord SoundboardPro.
import definePlugin, { OptionType } from "@utils/types";
import { useEffect, useState, showToast } from "@webpack/common";
import { definePluginSettings } from "@api/Settings";
import { Button } from "@components/Button";
const effects = { Pop: [800, 180, 0.13], Sweep: [180, 960, 0.5], Knock: [115, 56, 0.2], Zap: [1200, 60, 0.34] };
let audio: AudioContext | undefined;
let output = "";
function stop() {
    audio?.close().catch(() => {});
    audio = undefined;
}
async function play(key: keyof typeof effects) {
    stop();
    try {
        const ctx = audio = new AudioContext();
        if (output) await (ctx as any).setSinkId(output);
        if (audio !== ctx) return;
        await ctx.resume();
        if (audio !== ctx) return;
        const [from, to, length] = effects[key];
        const node = ctx.createOscillator(), gain = ctx.createGain(), start = ctx.currentTime;
        node.type = key === "Zap" ? "triangle" : "sine";
        node.frequency.setValueAtTime(from, start);
        node.frequency.exponentialRampToValueAtTime(to, start + length);
        gain.gain.setValueAtTime(0, start);
        gain.gain.linearRampToValueAtTime(settings.store.volume / 400, start + 0.008);
        gain.gain.exponentialRampToValueAtTime(0.0001, start + length);
        node.connect(gain).connect(ctx.destination);
        node.onended = () => { if (audio === ctx) stop(); };
        node.start();
        node.stop(start + length);
    } catch { stop(); showToast({ text: "Could not play on the selected output" }); }
}
function Pad() {
    const [devices, setDevices] = useState<MediaDeviceInfo[]>([]), [selected, select] = useState(output);
    useEffect(() => {
        let alive = true;
        navigator.mediaDevices?.enumerateDevices().then(list => {
            if (alive) setDevices(list.filter(d => d.kind === "audiooutput" && d.deviceId));
        }).catch(() => showToast({ text: "Only default playback available" }));
        return () => { alive = false; };
    }, []);
    return <div style={{ display: "grid", gap: 8, color: "var(--text-normal)" }}>
        {[{ deviceId: "", label: "Local output" }, ...devices].map((d, i) => <label key={d.deviceId}>
            <input type="radio" checked={selected === d.deviceId} onChange={() => select(output = d.deviceId)}/>{d.label || "Device " + i}
        </label>)}
        {(Object.keys(effects) as (keyof typeof effects)[]).map(k => <Button key={k} onClick={() => play(k)}>{k}</Button>)}
    </div>;
}
const settings = definePluginSettings({
    volume: { type: OptionType.SLIDER, markers: [1, 10, 20, 30, 50, 100], default: 20, description: "Effect level" },
    pad: { type: OptionType.COMPONENT, component: Pad }
});

export default definePlugin({
    name: "SoundboardPro",
    description: "Play one-shot synthesized effects from settings or the toolbox. Route to headphones or an installed virtual cable.",
    authors: [{ name: "x2b", id: 0n }, { name: "HexCord", id: 0n }],
    tags: ["Voice"],
    settings,
    toolboxActions: { "Play pop": () => play("Pop"), "Play sweep": () => play("Sweep"), "Play knock": () => play("Knock"), "Play zap": () => play("Zap") },
    stop() { stop(); output = ""; }
});
