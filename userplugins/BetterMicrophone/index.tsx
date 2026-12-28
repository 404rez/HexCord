/*
 * Vencord, a modification for Discord's desktop app
 * Copyright (c) 2023 Vendicated and contributors
 *
 * This program is free software: you can redistribute it and/or modify
 * it under the terms of the GNU General Public License as published by
 * the Free Software Foundation, either version 3 of the License, or
 * (at your option) any later version.
 *
 * This program is distributed in the hope that it will be useful,
 * but WITHOUT ANY WARRANTY; without even the implied warranty of
 * MERCHANTABILITY or FITNESS FOR A PARTICULAR PURPOSE.  See the
 * GNU General Public License for more details.
 *
 * You should have received a copy of the GNU General Public License
 * along with this program.  If not, see <https://www.gnu.org/licenses/>.
*/
// HexCord adaptation of evencord src/evencordplugins/betterMicrophone.desktop/index.tsx
import definePlugin, { OptionType } from "@utils/types";
import { definePluginSettings } from "@api/Settings";
import { MediaEngineStore, showToast } from "@webpack/common";
type Options = { encodingVoiceBitRate?: number };
type Transport = { setTransportOptions(options: Options): unknown };
type Connection = { context: string; conn?: Transport };
const settings = definePluginSettings({
    limit: { type: OptionType.SELECT, description: "Bitrate profile for future voice updates", options: [
        { label: "Bandwidth saver · 16 kbps", value: 16 },
        { label: "Speech · 32 kbps", value: 32, default: true },
        { label: "Balanced · 48 kbps", value: 48 },
        { label: "High · 64 kbps", value: 64 }
    ] }
});
const releases = new Map<Transport, () => void>();
let detach: (() => void) | undefined;
function patch(connection: Connection) {
    const transport = connection.conn;
    if (connection.context !== "default" || !transport?.setTransportOptions || releases.has(transport)) return;
    const original = transport.setTransportOptions;
    let prior: number | undefined;
    let active = true;
    function limited(this: Transport, options: Options) {
        const rate = options?.encodingVoiceBitRate;
        if (active && rate && rate > 0) {
            prior = rate;
            return original.call(this, { ...options, encodingVoiceBitRate: Math.min(rate, settings.store.limit * 1000) });
        }
        return original.call(this, options);
    }
    transport.setTransportOptions = limited;
    releases.set(transport, () => {
        active = false;
        if (transport.setTransportOptions !== limited) return;
        transport.setTransportOptions = original;
        if (prior) original.call(transport, { encodingVoiceBitRate: prior });
    });
}
function clear() {
    for (const restore of releases.values()) {
        try { restore(); } catch { showToast({ text: "Reconnect voice to restore the previous bitrate" }); }
    }
    releases.clear();
}

export default definePlugin({
    name: "BetterMicrophone",
    description: "Select a microphone bitrate cap for desktop voice connections. Discord and channel limits still apply.",
    authors: [{ name: "viciouscal and philhk", id: 0n }, { name: "HexCord", id: 0n }],
    tags: ["Voice"],
    settings,
    start() {
        const engine = MediaEngineStore.getMediaEngine() as any;
        if (!engine?.emitter?.on || !engine.emitter.removeListener) return showToast({ text: "Desktop voice engine required" });
        engine.emitter.on("connection", patch);
        detach = () => engine.emitter.removeListener("connection", patch);
        try { engine.eachConnection?.(patch); }
        catch { showToast({ text: "Reconnect voice to apply the selected profile" }); }
    },
    flux: { VOICE_CHANNEL_SELECT({ channelId }) { if (!channelId) clear(); }, LOGOUT: clear },
    stop() { detach?.(); detach = undefined; clear(); }
});
