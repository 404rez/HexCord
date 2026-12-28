/*
 * Vencord, a Discord client mod
 * Copyright (c) 2023 Vendicated and contributors
 * SPDX-License-Identifier: GPL-3.0-or-later
 */
// HexCord adaptation of Equicord ScreenRecorder.
import definePlugin, { OptionType } from "@utils/types";
import { showToast, Menu } from "@webpack/common";
import { definePluginSettings } from "@api/Settings";
import { Button } from "@components/Button";
import { saveFile } from "@utils/web";
const settings = definePluginSettings({
    duration: { type: OptionType.SLIDER, markers: [15, 30, 60, 90, 120], default: 60, description: "Maximum recording length in seconds" }
});
let recorder: MediaRecorder | undefined, button: HTMLButtonElement | undefined;
let timer: ReturnType<typeof setTimeout> | undefined;
let serial = 0, pending = false;
function stop(discard = false) {
    if (discard) serial++;
    pending = false;
    clearTimeout(timer);
    button?.remove();
    button = undefined;
    const r = recorder;
    recorder = undefined;
    if (!r) return;
    if (r.state !== "inactive") r.stop();
    r.stream.getTracks().forEach(t => t.stop());
}
async function toggle() {
    if (recorder) return stop();
    if (pending) return;
    const ticket = ++serial;
    pending = true;
    let stream: MediaStream | undefined;
    try {
        stream = await navigator.mediaDevices.getDisplayMedia({ video: true, audio: false });
        if (serial !== ticket) { stream.getTracks().forEach(t => t.stop()); return; }
        const r = recorder = new MediaRecorder(stream);
        const chunks: Blob[] = [];
        let size = 0;
        r.ondataavailable = ({ data }) => {
            if (ticket !== serial || !data.size) return;
            size += data.size;
            chunks.push(data);
            if (size >= 64 * 1024 * 1024 && recorder === r) stop();
        };
        r.onstop = () => {
            if (recorder === r) stop();
            if (ticket === serial && chunks.length) {
                const ext = r.mimeType.includes("mp4") ? ".mp4" : ".webm";
                saveFile(new File(chunks, "screen-" + Date.now() + ext, { type: r.mimeType }));
            }
        };
        r.onerror = () => {
            if (recorder !== r) return;
            stop(true);
            showToast({ text: "screen recording failed.", variant: "critical" });
        };
        for (const track of stream.getTracks())
            track.addEventListener("ended", () => { if (r === recorder) stop(); }, { once: true });
        button = document.createElement("button");
        button.textContent = "Stop screen recording and save";
        button.style.cssText = "position:fixed;top:44px;right:16px;z-index:2147483647;background:#99283c;color:white;border-radius:6px;padding:10px;-webkit-app-region:no-drag";
        button.onclick = () => stop();
        document.body.append(button);
        r.start(1000);
        timer = setTimeout(() => stop(), settings.store.duration * 1000);
    } catch {
        stream?.getTracks().forEach(t => t.stop());
        if (ticket === serial) {
            stop(true);
            showToast({ text: "screen recording unavailable or cancelled." });
        }
    } finally { if (serial === ticket) pending = false; }
}

export default definePlugin({
    name: "ScreenRecorder",
    description: "Record your screen locally from the toolbox or settings. Stop with the on-screen button to save.",
    authors: [{ name: "AutumnVN", id: 0n }, { name: "HexCord", id: 0n }],
    tags: ["Voice"],
    settings,
    settingsAboutComponent: () => <Button onClick={toggle}>Start or stop screen recording</Button>,
    toolboxActions: { "Start or stop screen recording": toggle },
    contextMenus: { "channel-attach"(children) {
        children.push(<Menu.MenuItem id="hc-record-screen" label={recorder ? "Stop and save screen recording" : "Record screen locally"} action={toggle}/>);
    } },
    flux: { LOGOUT() { stop(true); } },
    stop() { stop(true); }
});
