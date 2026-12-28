// SPDX-License-Identifier: GPL-3.0-or-later
// Based on nightcord / Soggy by sliwka. Copyright 2024–2026 Vendicated and contributors.
import { definePluginSettings } from "@api/Settings";
import definePlugin, { OptionType } from "@utils/types";
import { Button } from "@components/Button";
import { closeModal, Modal, openModal, showToast } from "@webpack/common";

const key = "hc-soggy";
const settings = definePluginSettings({
    volume: { type: OptionType.NUMBER, description: "Boop volume, 0 to 100.", default: 25 },
    pitch: { type: OptionType.NUMBER, description: "Boop pitch, 120 to 900 Hz.", default: 340 }
});
let audio: AudioContext | undefined;
function boop() {
    if (settings.store.volume <= 0) return;
    try {
        const ctx = audio ??= new AudioContext();
        const oscillator = ctx.createOscillator(), gain = ctx.createGain();
        const now = ctx.currentTime;
        oscillator.frequency.setValueAtTime(Math.max(120, Math.min(900, settings.store.pitch)), now);
        oscillator.frequency.exponentialRampToValueAtTime(190, now + 0.12);
        gain.gain.setValueAtTime(Math.min(0.18, settings.store.volume / 550), now);
        gain.gain.exponentialRampToValueAtTime(0.001, now + 0.14);
        oscillator.connect(gain); gain.connect(ctx.destination);
        oscillator.start(now); oscillator.stop(now + 0.15);
    } catch { showToast({ text: "Boop playback unavailable." }); }
}
function release() {
    void audio?.close().catch(() => undefined);
    audio = undefined;
}
function open() {
    openModal(props => <Modal {...props} title="Soggy cat" size="sm">
        <div style={{ position: "relative", width: "100%", aspectRatio: "1.25" }}>
            <svg viewBox="0 0 300 240" width="100%" aria-hidden="true">
                <path fill="#858999" d="M56 100 48 19Q89 29 113 62Q147 50 187 62Q216 28 252 19L244 100Q278 170 211 203Q150 225 89 203Q22 170 56 100Z" />
                <path fill="#f3d9d4" d="m64 41 36 27-32 19Zm172 0-36 27 32 19Z" />
                <path fill="#efe9df" d="M150 91Q126 134 87 154Q80 193 150 213Q220 193 213 154Q174 134 150 91" />
                {[100, 200].map(x => <g key={x}>
                    <circle cx={x} cy={115} r={25} fill="#272932" />
                    <circle cx={x - 6} cy={106} r={9} fill="#fff" />
                    <path d={"M" + x + " 136q-13 25 0 24q13 1 0-24"} fill="#8fc8e3" />
                </g>)}
                <path d="M150 153q-9 23-22 8m22-8q9 23 22 8M90 164l-63-7m63 16-61 8m181-17 63-7m-63 16 61 8" stroke="#363842" fill="none" strokeWidth="3" />
            </svg>
            <button type="button" onClick={boop} title="Boop" aria-label="Boop the cat’s nose"
                style={{ position: "absolute", left: "44%", top: "56%", width: "12%", height: "10%", borderRadius: "50%", background: "#bf7881", cursor: "pointer" }} />
        </div>
    </Modal>, { modalKey: key, onCloseCallback: release });
}

export default definePlugin({
    name: "Soggy",
    description: "Open a hand-drawn cat from the toolbox and tap its nose to play a soft boop.",
    authors: [{ name: "sliwka", id: 0n }],
    tags: ["Fun"],
    settings,
    toolboxActions: { "Soggy cat": open },
    settingsAboutComponent: () => <Button onClick={open}>Open Soggy cat</Button>,
    stop() { closeModal(key); release(); }
});
