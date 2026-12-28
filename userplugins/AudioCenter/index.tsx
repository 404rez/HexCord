/*
 * Vencord, a Discord client mod
 * Copyright (c) 2025 Vendicated and contributors
 * SPDX-License-Identifier: GPL-3.0-or-later
 */
// HexCord adaptation of TestCord AudioCenter.
import definePlugin, { OptionType } from "@utils/types";
import { showToast, useState, useEffect } from "@webpack/common";
import { definePluginSettings } from "@api/Settings";
import { Button } from "@components/Button";
let active: AudioContext | undefined;
const streams = new Set<MediaStream>();
let generation = 0, indicator: HTMLButtonElement | undefined;
function stop() {
    generation++;
    for (const stream of streams) stream.getTracks().forEach(t => t.stop());
    streams.clear();
    indicator?.remove();
    indicator = undefined;
    active?.close().catch(() => {});
    active = undefined;
}
async function mix(a: string, b: string, sink: string) {
    if (!a || !sink || a === b) return showToast({ text: "Choose an input, an optional different second input and an output" });
    stop();
    const id = generation;
    try {
        const ctx = active = new AudioContext();
        await (ctx as any).setSinkId(sink);
        if (id !== generation) return;
        const limiter = ctx.createDynamicsCompressor();
        limiter.threshold.value = settings.store.threshold;
        limiter.ratio.value = 16;
        limiter.connect(ctx.destination);
        indicator = document.createElement("button");
        indicator.textContent = "Stop Audio Center inputs";
        indicator.style.cssText = "position:fixed;right:20px;bottom:40px;padding:12px;background:#822;color:white;z-index:2147483645";
        indicator.onclick = stop;
        document.body.append(indicator);
        for (const [deviceId, level] of [[a, settings.store.first], [b, settings.store.second]] as const) {
            if (!deviceId) continue;
            const stream = await navigator.mediaDevices.getUserMedia({ audio: { deviceId: { exact: deviceId } } });
            if (generation !== id) { stream.getTracks().forEach(t => t.stop()); return; }
            streams.add(stream);
            stream.getAudioTracks()[0].onended = () => { if (id === generation) stop(); };
            const gain = ctx.createGain();
            gain.gain.value = Math.min(1, Math.max(0, level / 100));
            ctx.createMediaStreamSource(stream).connect(gain).connect(limiter);
        }
        await ctx.resume();
    } catch {
        if (generation !== id) return;
        stop();
        showToast({ text: "Audio routing unavailable. Check device access and browser output support." });
    }
}
function Devices() {
    const [list, setList] = useState<MediaDeviceInfo[]>([]);
    const [a, setA] = useState(""), [b, setB] = useState(""), [out, setOut] = useState("");
    useEffect(() => {
        let alive = true;
        navigator.mediaDevices?.enumerateDevices().then(devices => { if (alive) setList(devices); }).catch(() => showToast({ text: "Device list unavailable" }));
        return () => { alive = false; };
    }, []);
    function picker(title: string, selected: string, choose: (value: string) => void, kind: MediaDeviceKind) {
        return <fieldset><legend>{title}</legend>
            <label><input type="radio" name={title} checked={!selected} onChange={() => choose("")}/>None</label>
            {list.filter(d => d.deviceId && d.kind === kind).map((d, i) => <label key={d.deviceId} style={{ display: "block" }}>
                <input type="radio" name={title} checked={selected === d.deviceId} onChange={() => choose(d.deviceId)}/>
                {d.label || title + " " + (i + 1)}
            </label>)}
        </fieldset>;
    }
    return <div style={{ color: "var(--text-normal)", display: "grid", gap: 8 }}>
        Use headphones or a virtual cable to avoid feedback. Device labels require existing access. Restart mixing to apply changes.
        {picker("Input A", a, setA, "audioinput")}{picker("Input B", b, setB, "audioinput")}{picker("Output", out, setOut, "audiooutput")}
        <Button onClick={() => mix(a, b, out)}>Start mixing</Button><Button onClick={stop}>Stop mixing</Button>
    </div>;
}
const settings = definePluginSettings({
    first: { type: OptionType.SLIDER, markers: [0, 10, 25, 50, 75, 100], default: 25, description: "Input A (%)" },
    second: { type: OptionType.SLIDER, markers: [0, 10, 25, 50, 75, 100], default: 25, description: "Input B (%)" },
    threshold: { type: OptionType.SLIDER, markers: [-24, -18, -12, -6], default: -18, description: "Output compressor threshold (dB)" },
    devices: { type: OptionType.COMPONENT, component: Devices }
});

export default definePlugin({
    name: "AudioCenter",
    description: "Mix two chosen input devices with independent gain and a peak compressor to a selected audio output. Start explicitly in settings.",
    authors: [{ name: "x2b", id: 0n }, { name: "HexCord", id: 0n }],
    tags: ["Voice"],
    settings,
    toolboxActions: { "Stop Audio Center inputs": stop },
    flux: { LOGOUT: stop },
    stop
});
