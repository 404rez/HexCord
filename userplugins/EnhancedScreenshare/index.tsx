/*
 * Nightcord, a Discord client mod
 * Copyright (c) 2026 Vendicated and contributors
 * SPDX-License-Identifier: GPL-3.0-or-later
 */
// HexCord adaptation of nightcord EnhancedScreenshare.
import definePlugin, { OptionType } from "@utils/types";
import { Menu, MediaEngineStore, ApplicationStreamingStore, showToast } from "@webpack/common";
import { findStoreLazy } from "@webpack";
const games = findStoreLazy("RunningGameStore") as any;
const allowed = new Map<number, string>();
function applications() {
    const visible = games?.getVisibleRunningGames?.() ?? games?.getRunningGames?.() ?? [];
    const result = new Map<number, string>();
    for (const app of visible) if (Number.isSafeInteger(app.pid) && app.pid > 0 && app.name) result.set(app.pid, app.name);
    return result;
}
function reset() {
    if (!allowed.size) return;
    allowed.clear();
    try { (MediaEngineStore.getMediaEngine() as any)?.setSoundshareSources?.([], false); }
    catch { showToast({ text: "Could not reset shared audio. Stop and restart the share." }); }
}
function select(pid: number, name: string) {
    if (!ApplicationStreamingStore.getCurrentUserActiveStream()) return;
    const available = applications();
    if (available.get(pid) !== name) return reset();
    const engine = MediaEngineStore.getMediaEngine() as any;
    if (typeof engine?.setSoundshareSources !== "function") return showToast({ text: "This client cannot isolate application audio" });
    const next = new Map(allowed);
    if (next.has(pid)) next.delete(pid); else next.set(pid, name);
    for (const [id, label] of next) if (available.get(id) !== label) next.delete(id);
    try {
        engine.setSoundshareSources([...next.keys()], next.size > 0);
        allowed.clear();
        next.forEach((v, k) => allowed.set(k, v));
    } catch { showToast({ text: "Could not apply application audio" }); }
}
function menu(items: any[]) {
    if (!ApplicationStreamingStore.getCurrentUserActiveStream()) return;
    const apps = applications();
    items.push(<Menu.MenuItem id="hc-share-audio" label="Share audio from…">
        {[...apps].map(([pid, name]) => <Menu.MenuCheckboxItem id={"hc-audio-" + pid} key={pid} label={name}
            checked={allowed.has(pid)} action={() => select(pid, name)}/>)}
        {!apps.size && <Menu.MenuItem id="hc-share-empty" label="No running applications detected" disabled/>}
        <Menu.MenuItem id="hc-share-reset" label="Restore default audio routing" action={reset}/>
    </Menu.MenuItem>);
}

export default definePlugin({
    name: "EnhancedScreenshare",
    description: "Choose running application audio sources for your current desktop share on clients with soundshare source controls.",
    authors: [{ name: "Nightcord", id: 0n }, { name: "HexCord", id: 0n }],
    tags: ["Voice"],
    contextMenus: { "stream-settings": menu },
    flux: {
        STREAM_DELETE() { if (!ApplicationStreamingStore.getCurrentUserActiveStream()) reset(); },
        VOICE_CHANNEL_SELECT: reset,
        RUNNING_GAMES_CHANGE() {
            if (!allowed.size) return;
            const active = applications();
            for (const [pid, name] of allowed) if (active.get(pid) !== name) return reset();
        }
    },
    stop: reset
});
