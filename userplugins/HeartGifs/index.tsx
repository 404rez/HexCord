// SPDX-License-Identifier: GPL-3.0-or-later
// Based on OpenCord / HeartGifs by x2b. Copyright 2024–2026 Vendicated and contributors.
import { definePluginSettings } from "@api/Settings";
import definePlugin, { OptionType } from "@utils/types";
import { Button } from "@components/Button";
import { insertTextIntoChatInputBox } from "@utils/discord";
import type { RenderModalProps } from "@vencord/discord-types";
import { closeModal, Menu, Modal, openModal, SelectedChannelStore, showToast, TextInput, UserStore, useState } from "@webpack/common";
import { links, Saved, saved, update } from "./store";

const settings = definePluginSettings({
    folder: { type: OptionType.STRING, description: "Default folder name for new links.", default: "Favorites" }
});
const key = "hc-heart-library";
let generation = 0;
function close() { generation++; closeModal(key); }

function Gallery({ props, items, owner, incoming, channel }: {
    props: RenderModalProps; items: Saved[]; owner: string; incoming: string[]; channel: string;
}) {
    const [rows, setRows] = useState(items);
    const [query, search] = useState("");
    const [folder, name] = useState(settings.store.folder);
    const [busy, lock] = useState(false);
    const found = rows.filter(r => (r.folder + " " + r.url).toLowerCase().includes(query.toLowerCase()));
    async function change(urls: string[], target?: string) {
        if (busy || owner !== UserStore.getCurrentUser()?.id) return;
        lock(true);
        try {
            const count = await update(owner, urls, target);
            if (count < urls.length) showToast({ text: "Some links were skipped. The local limit is 1,000." });
            setRows(await saved(owner));
        } catch { showToast({ text: "Could not update local GIFs.", variant: "critical" }); }
        finally { lock(false); }
    }
    return <Modal {...props} title="Heart GIFs" size="md">
        <TextInput value={folder} maxLength={40} onChange={name} aria-label="Destination folder" placeholder="Folder" />
        {incoming.length > 0 && <Button disabled={busy} onClick={() => change(incoming, folder)}>Save {incoming.length} links here</Button>}
        <TextInput value={query} onChange={search} aria-label="Search GIF links" placeholder="Search folders or links" />
        <p style={{ color: "var(--text-muted)" }}>{found.length} matches · showing up to 60</p>
        {found.slice(0, 60).map(({ url, folder: group }) => <div key={url} style={{ marginBlock: 12 }}>
            <p style={{ color: "var(--text-normal)", overflowWrap: "anywhere" }}>{group} · {url}</p>
            <div style={{ display: "flex", gap: 6 }}>
                <Button onClick={() => {
                    if (owner !== UserStore.getCurrentUser()?.id || !channel || SelectedChannelStore.getChannelId() !== channel) return;
                    props.onClose();
                    insertTextIntoChatInputBox(url + " ");
                }}>Insert</Button>
                <Button disabled={busy} variant="secondary" onClick={() => change([url], folder)}>Move here</Button>
                <Button disabled={busy} variant="secondary" onClick={() => change([url])}>Remove</Button>
            </div>
        </div>)}
    </Modal>;
}
async function open(incoming: string[] = []) {
    const owner = UserStore.getCurrentUser()?.id;
    const channel = SelectedChannelStore.getChannelId();
    if (!owner || !channel) return;
    const token = ++generation;
    try {
        const items = await saved(owner);
        if (token !== generation || owner !== UserStore.getCurrentUser()?.id) return;
        openModal(props => <Gallery {...{ props, items, incoming, owner, channel }} />, { modalKey: key });
    } catch { showToast({ text: "Could not load local GIFs.", variant: "critical" }); }
}

export default definePlugin({
    name: "HeartGifs",
    description: "Save public GIF links to local folders, search them and insert favorites into drafts.",
    authors: [{ name: "x2b", id: 0n }],
    tags: ["Chat", "Media"],
    settings,
    stop: close,
    flux: { LOGOUT: close },
    toolboxActions: { "Heart GIFs": () => open() },
    contextMenus: {
        "channel-attach"(children) {
            children.push(<Menu.MenuItem id="hc-heart-open" label="Heart GIFs" action={() => open()} />);
        },
        message(children, { message }) {
            if (!message?.content || message.blocked) return;
            const urls = links(message.content);
            if (urls.length) children.push(<Menu.MenuItem id="hc-heart-save" label="Save to Heart GIFs" action={() => open(urls)} />);
        }
    }
});
