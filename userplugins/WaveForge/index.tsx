/*
 * Vencord, a Discord client mod
 * Copyright (c) 2026 Vendicated and contributors
 * SPDX-License-Identifier: GPL-3.0-or-later
 */
// HexCord adaptation of TestCord WaveForge.
import definePlugin, { OptionType } from "@utils/types";
import { Menu, Modal, openModal, closeModal, showToast, useState, useEffect, UserStore } from "@webpack/common";
import { Button } from "@components/Button";
import { allowed, publish } from "../ClipUpload/upload";
import { encodeOggOpus } from "./convert";
import type { RenderModalProps } from "@vencord/discord-types";
const key = "hc-waveforge";
let pending: AbortController | undefined;
function cancel() { pending?.abort(); pending = undefined; }
function close() { cancel(); closeModal(key); }
type Shape = "Audio" | "Mirror" | "Pulse" | "Wave" | "Draw";
export function waveform(samples: Float32Array, shape: Shape, drawing: number[]) {
    const bins = new Uint8Array(128);
    for (let i = 0; i < bins.length; i++) {
        const begin = Math.floor(samples.length * i / bins.length);
        const end = Math.floor(samples.length * (i + 1) / bins.length);
        let power = 0;
        for (let j = begin; j < end; j++) power += samples[j] ** 2;
        const level = Math.sqrt(power / Math.max(1, end - begin));
        bins[i] = Math.min(255, Math.round(512 * level));
        if (shape === "Pulse") bins[i] = i % 16 < 5 ? 220 : 25;
        if (shape === "Wave") bins[i] = 128 + Math.round(120 * Math.sin(i / 6));
        if (shape === "Draw") bins[i] = drawing[Math.floor(i / 8)];
    }
    if (shape === "Mirror") for (let i = 0; i < 64; i++) bins[127 - i] = bins[i];
    return bins;
}
async function decode(file: File) {
    if (!file.type.startsWith("audio/") || file.size > 12 * 1024 * 1024) throw Error();
    const context = new OfflineAudioContext(1, 1, 48000);
    const audio = await context.decodeAudioData(await file.arrayBuffer());
    if (audio.duration < 0.5 || audio.duration > 180) throw Error();
    const mix = new Float32Array(audio.length);
    for (let i = 0; i < audio.numberOfChannels; i++) {
        const channel = audio.getChannelData(i);
        for (let j = 0; j < mix.length; j++) mix[j] += channel[j] / audio.numberOfChannels;
    }
    return mix;
}
function Forge({ props, id, owner }: { props: RenderModalProps; id: string; owner: string; }) {
    const [input, setInput] = useState<Float32Array>(), [begin, trimStart] = useState(0), [end, trimEnd] = useState(0);
    const [gain, amplify] = useState(100), [shape, select] = useState<Shape>("Audio");
    const [drawing, draw] = useState<number[]>(Array(16).fill(100));
    const [preview, show] = useState<{ file: File; url: string; duration: number; samples: Float32Array; }>();
    const [busy, lock] = useState(false);
    useEffect(() => cancel, []);
    useEffect(() => () => { if (preview) URL.revokeObjectURL(preview.url); }, [preview]);
    async function run(task: (signal: AbortSignal) => Promise<void>, error: string) {
        if (pending) return;
        const work = pending = new AbortController();
        lock(true);
        try { await task(work.signal); }
        catch { if (!work.signal.aborted) showToast({ text: error }); }
        finally { if (pending === work) { pending = undefined; lock(false); } }
    }
    function load(file: File) {
        show(undefined);
        setInput(undefined);
        run(async signal => {
            const data = await decode(file);
            signal.throwIfAborted();
            setInput(data);
            trimStart(0);
            trimEnd(data.length / 48000);
        }, "Choose a playable audio file between half a second and three minutes, up to 12 MB");
    }
    function prepare() {
        if (!input || end - begin < 0.5) return;
        run(async signal => {
            const samples = input.slice(Math.floor(begin * 48000), Math.round(end * 48000));
            for (let i = 0; i < samples.length; i++) samples[i] = Math.max(-1, Math.min(1, samples[i] * gain / 100));
            const blob = await encodeOggOpus(samples, 48000, 64000, signal);
            signal.throwIfAborted();
            const file = new File([blob], "voice-message.ogg", { type: "audio/ogg; codecs=opus" });
            show({ file, url: URL.createObjectURL(file), duration: samples.length / 48000, samples });
        }, "Could not encode Opus. A client with WebCodecs audio support is required.");
    }
    const bins = preview && waveform(preview.samples, shape, drawing);
    function send() {
        if (!preview || !bins) return;
        run(async signal => {
            await publish(id, owner, preview.file, { waveform: btoa(String.fromCharCode(...bins)), duration: preview.duration }, signal);
            if (!signal.aborted) close();
        }, "Unable to send voice message. Check chat permissions and file limits.");
    }
    function slider(label: string, value: number, max: number, update: (v: number) => void, step = 0.05) {
        return <label>{label} {Number(value.toFixed(2))}
            <input type="range" min={0} step={step} disabled={busy} max={max} value={value}
                style={{ width: "100%" }} onChange={event => { show(undefined); update(Number(event.currentTarget.value)); }}/>
        </label>;
    }
    return <Modal {...props} title="WaveForge" size="md">
        <div style={{ display: "grid", gap: 12, maxHeight: "66vh", overflow: "auto" }}>
            <label>Local audio <input type="file" accept="audio/*" disabled={busy} onChange={e => {
                const f = e.currentTarget.files?.[0];
                if (f) load(f);
                e.currentTarget.value = "";
            }}/></label>
            {input && <>
                {slider("Start (s)", begin, input.length / 48000, trimStart)}
                {slider("End (s)", end, input.length / 48000, trimEnd)}
                {slider("Gain (%)", gain, 200, amplify, 1)}
                <Button disabled={busy || end - begin < 0.5} onClick={prepare}>Encode preview</Button>
            </>}
            {preview && bins && <>
                <audio src={preview.url} controls style={{ width: "100%" }}/>
                <div style={{ display: "flex", flexWrap: "wrap", gap: 6 }}>
                    {(["Audio", "Mirror", "Pulse", "Wave", "Draw"] as const).map(s =>
                        <label key={s}><input type="radio" name={key} checked={shape === s} disabled={busy} onChange={() => select(s)}/> {s}</label>)}
                </div>
                <div aria-label="Waveform" style={{ display: "flex", alignItems: "center", height: 64, gap: 1 }}>
                    {Array.from(bins, (level, i) => <span key={i} style={{ flex: 1, height: 2 + level * 0.24, background: "var(--text-link)" }}/>)}
                </div>
                {shape === "Draw" && <div style={{ display: "grid", gridTemplateColumns: "repeat(16, 1fr)" }}>
                    {drawing.map((v, i) => <input key={i} type="range" min={1} max={255} aria-label={"Bar " + (i + 1)}
                        style={{ writingMode: "vertical-lr", direction: "rtl", height: 90, width: 18 }}
                        disabled={busy} value={v} onChange={e => draw(drawing.map((n, j) => i === j ? Number(e.currentTarget.value) : n))}/>)}
                </div>}
                <Button disabled={busy} onClick={send}>Send voice message to current chat</Button>
            </>}
        </div>
    </Modal>;
}

export default definePlugin({
    name: "WaveForge",
    description: "Edit an audio file into an Opus voice message. Trim, preview, adjust gain and design a waveform before sending from the attachment menu.",
    authors: [{ name: "Ven, Vap, Nickyux and dsghwww_41599", id: 0n }, { name: "HexCord", id: 0n }],
    tags: ["Voice"],
    contextMenus: { "channel-attach"(items, { channel }) {
        if (channel && allowed(channel.id, true)) items.push(<Menu.MenuItem id="hc-waveforge-edit" label="Edit voice message in WaveForge" action={() => {
            const owner = UserStore.getCurrentUser()?.id;
            if (owner) openModal(props => <Forge props={props} id={channel.id} owner={owner}/>, { modalKey: key });
        }}/>);
    } },
    flux: { CHANNEL_SELECT: close, LOGOUT: close },
    stop: close
});
