/*
 * Vencord, a Discord client mod
 * Copyright (c) 2026 Vendicated and contributors
 * SPDX-License-Identifier: GPL-3.0-or-later
 */
// HexCord adaptation of TestCord VoiceDictation.
import definePlugin, { OptionType } from "@utils/types";
import { SelectedChannelStore, showToast, ComponentDispatch } from "@webpack/common";
import { definePluginSettings } from "@api/Settings";
const settings = definePluginSettings({
    language: { type: OptionType.STRING, default: "", description: "Language tag such as en-US. Blank uses the system language." },
    local: { type: OptionType.BOOLEAN, default: true, description: "Require on-device recognition. Turning this off permits your browser to send audio to its provider." }
});
let session: any, timer: ReturnType<typeof setTimeout> | undefined;
function cancel() {
    clearTimeout(timer);
    const previous = session;
    session = undefined;
    previous?.abort();
}
function dictate() {
    if (session) return cancel();
    const Speech = (window as any).SpeechRecognition ?? (window as any).webkitSpeechRecognition;
    const channel = SelectedChannelStore.getChannelId();
    if (!Speech || !channel) return showToast({ text: "Open a chat in a browser with speech recognition" });
    const speech = new Speech();
    if (settings.store.local) {
        if (!("processLocally" in speech)) return showToast({ text: "Local dictation unavailable on this client" });
        speech.processLocally = true;
    }
    speech.lang = settings.store.language.trim() || navigator.language;
    speech.onresult = (event: any) => {
        if (session !== speech || !event.results[0]?.isFinal) return;
        const text = event.results[0][0]?.transcript?.trim();
        if (text && channel === SelectedChannelStore.getChannelId()) {
            ComponentDispatch.dispatchToLastSubscribed("INSERT_TEXT", { rawText: text + " ", plainText: text + " " });
        }
        cancel();
    };
    speech.onerror = () => {
        if (session === speech) showToast({ text: "Dictation failed. Check microphone permissions and language pack." });
    };
    speech.onend = () => { if (session === speech) { clearTimeout(timer); session = undefined; } };
    try {
        session = speech;
        speech.start();
        timer = setTimeout(cancel, 30000);
        showToast({ text: "Listening for one phrase. Use the same action to cancel." });
    } catch { cancel(); showToast({ text: "Could not start dictation" }); }
}

export default definePlugin({
    name: "VoiceDictation",
    description: "Dictate one draft from the toolbox with your browser’s speech recognizer. Browser speech services may process audio online.",
    authors: [{ name: "User", id: 0n }, { name: "HexCord", id: 0n }],
    tags: ["Voice"],
    settings,
    toolboxActions: { "Dictate or cancel draft": dictate },
    flux: { CHANNEL_SELECT: cancel, LOGOUT: cancel },
    stop: cancel
});
