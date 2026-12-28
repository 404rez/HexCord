/*
 * Nightcord, a Discord client mod
 * Copyright (c) 2026 Vendicated and contributors
 * SPDX-License-Identifier: GPL-3.0-or-later
 */
// HexCord adaptation of Nightcord SoundCordPlayer by nobody.
import { isPluginEnabled } from "@api/PluginManager";
import { definePluginSettings } from "@api/Settings";
import { Button } from "@components/Button";
import definePlugin, { OptionType, PluginNative } from "@utils/types";
import { closeModal, Menu, Modal, openModal, showToast, TextInput, useState } from "@webpack/common";
import { publicLink } from "./link";

const settings = definePluginSettings({
    favorites: { type: OptionType.CUSTOM, default: [] as string[] }
});
const native = () => VencordNative.pluginHelpers?.SoundCordPlayer as PluginNative<typeof import("./native")> | undefined;
const key = "hc-soundcord-queue";
let queue: string[] = [];

function close() {
    void native()?.close().catch(() => showToast({ text: "Close the floating player manually." }));
}
function stop() {
    queue = [];
    closeModal(key);
    close();
}
function add(raw: string) {
    const link = publicLink(raw);
    if (!link) return showToast({ text: "Enter a public SoundCloud track or playlist URL." });
    if (queue.includes(link)) return;
    if (queue.length >= 50) return showToast({ text: "The queue holds 50 items." });
    queue.push(link);
}
async function play(link: string) {
    if (!isPluginEnabled("SoundCordPlayer")) return;
    const player = native();
    if (!player) return showToast({ text: "The floating player requires desktop Discord." });
    try { await player.openTrack(link); }
    catch { showToast({ text: "Could not open this SoundCloud link." }); }
}
function Panel() {
    const [input, setInput] = useState("");
    const [, update] = useState(0);
    const { favorites } = settings.use(["favorites"]);
    function change(fn: () => void) { fn(); update(n => n + 1); }
    function favorite(url: string) {
        if (favorites.includes(url)) settings.store.favorites = favorites.filter(item => item !== url);
        else if (favorites.length < 100) settings.store.favorites = [...favorites, url];
        else showToast({ text: "Remove a favorite before adding another." });
    }
    return <>
        <p>Open sends the public link to SoundCloud. Use the player to start playback. Favorites stay in HexCord settings across accounts.</p>
        <TextInput value={input} onChange={setInput} placeholder="https://soundcloud.com/artist/track" aria-label="Track or playlist URL"/>
        <div style={{ display: "flex", flexWrap: "wrap", gap: 8 }}>
            <Button onClick={() => change(() => add(input))}>Queue link</Button>
            <Button onClick={close}>Close player</Button>
        </div>
        <div style={{ maxHeight: "50vh", overflowY: "auto" }}>
            <h3>Queue ({queue.length})</h3>
            {queue.map((url, i) => <div key={url} style={{ marginBottom: 12 }}>
                <p style={{ overflowWrap: "anywhere" }}>{url.slice(23)}</p>
                <div style={{ display: "flex", flexWrap: "wrap", gap: 6 }}>
                    <Button onClick={() => play(url)}>Open</Button>
                    <Button onClick={() => favorite(url)}>{favorites.includes(url) ? "Unfavorite" : "Favorite"}</Button>
                    {i > 0 && <Button onClick={() => change(() => { [queue[i-1], queue[i]] = [queue[i], queue[i-1]]; })}>Move up</Button>}
                    <Button onClick={() => change(() => { queue.splice(i, 1); })}>Remove</Button>
                </div>
            </div>)}
            <h3>Favorites ({favorites.length})</h3>
            {favorites.map(url => <div key={url}>
                <p style={{ overflowWrap: "anywhere" }}>{url.slice(23)}</p>
                <Button onClick={() => change(() => add(url))}>Queue</Button>
                <Button onClick={() => favorite(url)}>Unfavorite</Button>
            </div>)}
        </div>
    </>;
}
function open() {
    if (isPluginEnabled("SoundCordPlayer"))
        openModal(props => <Modal {...props} title="SoundCord"><Panel/></Modal>, { modalKey: key });
}

export default definePlugin({
    name: "SoundCordPlayer",
    description: "Queue public SoundCloud tracks and sets in a floating desktop player with local favorites.",
    authors: [{ name: "nobody", id: 0n }, { name: "HexCord", id: 0n }],
    tags: ["Media"],
    settings,
    settingsAboutComponent: () => <Button onClick={open} disabled={!isPluginEnabled("SoundCordPlayer")}>Open SoundCord</Button>,
    toolboxActions: { "Open SoundCord": open, "Close SoundCord player": close },
    contextMenus: {
        message(children, { message }) {
            const link = (message?.content?.match(/https:\/\/[^\s<>]+/g) ?? []).map(publicLink).find(Boolean);
            if (link) children.push(<Menu.MenuItem id="hc-soundcord-add" label="Add to SoundCord queue" action={() => { add(link); open(); }}/>);
        }
    },
    stop,
    flux: { LOGOUT: stop }
});
