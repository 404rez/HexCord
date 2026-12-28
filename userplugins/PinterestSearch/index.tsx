/*
 * Vencord, a Discord client mod
 * Copyright (c) 2026 Vendicated and contributors
 * SPDX-License-Identifier: GPL-3.0-or-later
 */
// HexCord adaptation of TestCord src/testcordplugins/PinterestProfiles/index.tsx
import definePlugin, { PluginNative } from "@utils/types";
import { Button } from "@components/Button";
import { insertTextIntoChatInputBox } from "@utils/discord";
import { Modal, openModal, closeModal, TextInput, useState, SelectedChannelStore } from "@webpack/common";
const api = () => VencordNative.pluginHelpers?.PinterestSearch as PluginNative<typeof import("./native")> | undefined;
const id = "hc-pin-search";
let enabled = false;
function Picker({ close }: { close: () => void }) {
    const [query, change] = useState("");
    const [rows, set] = useState<string[]>([]);
    const [gif, filter] = useState(false);
    const [state, report] = useState("");
    const [channel] = useState(SelectedChannelStore.getChannelId());
    async function search() {
        const client = api();
        if (!client || !enabled) return report("Desktop only");
        try {
            report("Searching…");
            const results = await client.search(query, gif);
            set(results);
            report(results.length + " results");
        } catch { report("Pinterest search unavailable"); }
    }
    return <><TextInput value={query} onChange={change} aria-label="Pinterest query" placeholder="Search public pins"/>
        <label><input type="checkbox" checked={gif} onChange={() => filter(!gif)}/> GIFs only</label>
        <Button onClick={search} disabled={!query.trim() || state === "Searching…"}>Search Pinterest</Button>
        <p role="status">{state}</p>
        <div style={{ display: "grid", gridTemplateColumns: "repeat(3,1fr)", gap: 8, maxHeight: 420, overflow: "auto" }}>
            {rows.map((src, i) => <button key={src} onClick={() => {
                if (!enabled || !channel || channel !== SelectedChannelStore.getChannelId()) return report("Reopen in the target channel");
                close();
                insertTextIntoChatInputBox(src + " ");
            }}><img width={120} height={120} style={{ objectFit: "contain" }} loading="lazy" src={src} referrerPolicy="no-referrer" alt={"Insert pin " + (i+1)}/></button>)}
        </div></>;
}
function open() {
    if (enabled) openModal(props => <Modal {...props} title="Pinterest"><Picker close={props.onClose}/></Modal>, { modalKey: id });
}

export default definePlugin({
    name: "PinterestSearch",
    description: "Search public Pinterest images and GIFs on desktop and insert selected links into your draft.",
    authors: [{ name: "omaw", id: 0n }, { name: "HexCord", id: 0n }],
    tags: ["Media"],
    toolboxActions: { "Search Pinterest": open },
    start() { enabled = true; },
    stop() { enabled = false; closeModal(id); void api()?.cancel().catch(() => undefined); },
    settingsAboutComponent: () => <Button onClick={open} disabled={!enabled}>Search Pinterest</Button>
});
