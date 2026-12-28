/*
 * Vencord, a Discord client mod
 * Copyright (c) 2026 Vendicated and contributors
 * SPDX-License-Identifier: GPL-3.0-or-later
 */
// HexCord adaptation of evencord Reclip.
import definePlugin, { OptionType } from "@utils/types";
import { showToast } from "@webpack/common";
import { definePluginSettings } from "@api/Settings";
import { Button } from "@components/Button";
import { saveFile } from "@utils/web";
const settings = definePluginSettings({
    duration: { type: OptionType.SLIDER, description: "Maximum replay length in seconds. Clips span half to all of this interval after warmup.", markers: [10, 20, 30, 60], default: 30, stickToMarkers: true },
    audio: { type: OptionType.BOOLEAN, description: "Request shared audio from the screen picker", default: false },
    start: { type: OptionType.COMPONENT, component: () => <Button onClick={toggle}>Start or stop replay buffer</Button> }
});
type BufferSlot = { recorder: MediaRecorder; parts: Blob[]; save: boolean; bytes: number; };
const slots = new Set<BufferSlot>();
let capture: MediaStream | undefined, indicator: HTMLElement | undefined, generation = 0, pending = false;
let timer: ReturnType<typeof setInterval> | undefined;
function retire(slot: BufferSlot) {
    slots.delete(slot);
    if (slot.recorder.state !== "inactive") slot.recorder.stop();
}
function stop() {
    generation++;
    pending = false;
    clearInterval(timer);
    for (const slot of slots) retire(slot);
    capture?.getTracks().forEach(t => t.stop());
    capture = undefined;
    indicator?.remove();
    indicator = undefined;
}
function rotate() {
    if (!capture) return;
    if (slots.size >= 2) retire([...slots][0]);
    try {
        const recorder = new MediaRecorder(capture, { mimeType: "video/webm", videoBitsPerSecond: 1800000 });
        const slot: BufferSlot = { recorder, parts: [], save: false, bytes: 0 };
        const token = generation;
        recorder.ondataavailable = ({ data }) => {
            if (token !== generation || !data.size) return;
            slot.bytes += data.size;
            if (slot.bytes > 32 * 1024 * 1024) {
                stop();
                showToast({ text: "Replay buffer stopped at memory limit" });
                return;
            }
            slot.parts.push(data);
        };
        recorder.onstop = () => {
            slots.delete(slot);
            if (slot.save && token === generation && slot.parts.length) {
                saveFile(new File(slot.parts, "replay-" + Date.now() + ".webm", { type: "video/webm" }));
            }
            slot.parts.length = 0;
        };
        recorder.onerror = () => { if (token === generation) { stop(); showToast({ text: "Replay recording failed" }); } };
        recorder.start(1000);
        slots.add(slot);
    } catch { stop(); showToast({ text: "This browser cannot buffer WebM video" }); }
}
function save() {
    const [oldest] = slots;
    if (!oldest) return;
    oldest.save = true;
    retire(oldest);
    rotate();
}
function shortcut(e: KeyboardEvent) {
    if (capture && e.ctrlKey && e.altKey && !e.shiftKey && !e.repeat && e.code === "KeyR") {
        e.preventDefault();
        save();
    }
}
let enabled = false;
async function toggle() {
    if (!enabled) return showToast({ text: "Enable Reclip first" });
    if (capture || pending) return stop();
    pending = true;
    const token = ++generation;
    try {
        const stream = await navigator.mediaDevices.getDisplayMedia({
            audio: settings.store.audio, video: { frameRate: { max: 24 }, height: { max: 720 } }
        });
        if (generation !== token) { stream.getTracks().forEach(t => t.stop()); return; }
        capture = stream;
        pending = false;
        stream.getVideoTracks()[0].onended = () => { if (generation === token) stop(); };
        indicator = document.createElement("aside");
        indicator.style.cssText = "position:fixed;top:8px;right:80px;z-index:2147483645;background:#631b26;color:white;display:flex;gap:12px;padding:8px;border-radius:6px";
        indicator.textContent = stream.getAudioTracks().length ? "Replay · video and audio" : "Replay · video";
        for (const [label, fn] of [["Save recent", save], ["Stop and discard", stop]] as const) {
            const button = document.createElement("button");
            button.style.cssText = "background:transparent;color:inherit;text-decoration:underline";
            button.textContent = label;
            button.onclick = fn;
            indicator.append(button);
        }
        document.body.append(indicator);
        timer = setInterval(rotate, settings.store.duration * 500);
        rotate();
    } catch { if (generation === token) { stop(); showToast({ text: "Replay capture cancelled or unavailable" }); } }
}

export default definePlugin({
    name: "Reclip",
    description: "Keep a short replay buffer for a screen or window you pick. Save recent footage with Ctrl+Alt+R while capture is visible.",
    authors: [{ name: "EvenCord", id: 0n }, { name: "HexCord", id: 0n }],
    tags: ["Media"],
    settings,
    start() { enabled = true; document.addEventListener("keydown", shortcut); },
    toolboxActions: { "Start or stop replay buffer": toggle, "Save recent footage": save },
    flux: { LOGOUT: stop },
    stop() { enabled = false; document.removeEventListener("keydown", shortcut); stop(); }
});
