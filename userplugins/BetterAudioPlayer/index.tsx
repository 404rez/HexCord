/*
 * Vencord, a Discord client mod
 * Copyright (c) 2024 Vendicated and contributors
 * SPDX-License-Identifier: GPL-3.0-or-later
 */
// HexCord adaptation of Equicord BetterAudioPlayer by creations.
import { definePluginSettings } from "@api/Settings";
import definePlugin, { OptionType } from "@utils/types";

const settings = definePluginSettings({
    wave: { type: OptionType.BOOLEAN, default: true, description: "Show waveform" },
    bars: { type: OptionType.BOOLEAN, default: true, description: "Show frequency bars" },
    color: { type: OptionType.STRING, default: "#b9d1ff", description: "Waveform color (six-digit hex)" },
});

let enabled = false;
let modal: HTMLDialogElement | undefined;
let audio: HTMLAudioElement | undefined;
let context: AudioContext | undefined;
let frame = 0;

function close() {
    cancelAnimationFrame(frame);
    if (audio) audio.onplay = audio.onpause = audio.onerror = null;
    audio?.pause();
    audio?.removeAttribute("src");
    audio?.load();
    audio = undefined;
    context?.close().catch(error => console.warn("Audio player shutdown", error));
    context = undefined;
    modal?.remove();
    modal = undefined;
}

function play(url: string, name: string) {
    if (!enabled || !/^https:\/\/(?:cdn\.discordapp\.com|media\.discordapp\.net)\/attachments\//.test(url)) return;
    close();
    modal = document.body.appendChild(document.createElement("dialog"));
    modal.setAttribute("aria-label", "Audio player");
    modal.style.cssText = "background:#191a1d;color:#eef0f4;padding:18px;border:1px solid #44474c;border-radius:12px;width:min(460px,85vw)";
    const heading = document.createElement("p");
    heading.textContent = name;
    heading.style.overflowWrap = "anywhere";
    const canvas = document.createElement("canvas");
    canvas.width = 480;
    canvas.height = 128;
    canvas.style.width = "100%";
    const dismiss = document.createElement("button");
    dismiss.textContent = "Close";
    dismiss.style.cssText = "display:block;color:inherit;padding:8px;cursor:pointer";
    dismiss.onclick = close;
    audio = document.createElement("audio");
    audio.crossOrigin = "anonymous";
    audio.controls = true;
    audio.style.width = "100%";
    audio.onerror = () => { heading.textContent = "Could not load this attachment."; };
    modal.append(heading, canvas, audio, dismiss);
    modal.oncancel = close;
    modal.showModal();
    try {
        context = new AudioContext();
        const analyser = context.createAnalyser();
        analyser.fftSize = 512;
        context.createMediaElementSource(audio).connect(analyser).connect(context.destination);
        const data = new Uint8Array(analyser.frequencyBinCount);
        const ctx = canvas.getContext("2d")!;
        const draw = () => {
            if (!audio || audio.paused) return;
            ctx.clearRect(0, 0, 480, 128);
            if (settings.store.bars) {
                analyser.getByteFrequencyData(data);
                ctx.fillStyle = "#82909f";
                for (let i = 0; i < 80; i++) ctx.fillRect(i * 6, 128, 4, -data[i * 3] / 2);
            }
            if (settings.store.wave) {
                analyser.getByteTimeDomainData(data);
                ctx.strokeStyle = /^#[a-f0-9]{6}$/i.test(settings.store.color) ? settings.store.color : "#b9d1ff";
                ctx.beginPath();
                for (let i = 0; i < data.length; i++) ctx.lineTo(i * 480 / data.length, data[i] / 2);
                ctx.stroke();
            }
            if (!window.matchMedia("(prefers-reduced-motion: reduce)").matches) frame = requestAnimationFrame(draw);
        };
        audio.onplay = () => {
            cancelAnimationFrame(frame);
            void context?.resume();
            draw();
        };
        audio.onpause = () => cancelAnimationFrame(frame);
        audio.src = url;
    } catch {
        heading.textContent = "Audio visualization unavailable on this device.";
    }
}

export default definePlugin({
    name: "BetterAudioPlayer",
    description: "Open an audio attachment in a local player with live waveform and spectrum views.",
    authors: [{ name: "creations", id: 0n }, { name: "HexCord", id: 0n }],
    tags: ["Media","Chat"],
    settings,
    dependencies: ["MessageAccessoriesAPI"],
    renderMessageAccessory({ message }) {
        const clips = message?.attachments?.filter((item: any) => /\.(?:mp3|wav|ogg|flac|m4a|opus)$/i.test(item.filename));
        if (!clips?.length) return null;
        return clips.map((clip: any) => <button key={clip.id} type="button" style={{ color: "var(--text-link)", display: "block" }}
            onClick={() => play(clip.url, clip.filename)}>Visualize {clip.filename}</button>);
    },
    start() { enabled = true; },
    stop() {
        enabled = false;
        close();
    }
});
