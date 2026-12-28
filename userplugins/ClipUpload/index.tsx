/*
 * Vencord, a Discord client mod
 * Copyright (c) 2026 Vendicated and contributors
 * SPDX-License-Identifier: GPL-3.0-or-later
 */
// HexCord adaptation of Equicord ClipUpload.
import definePlugin, { OptionType } from "@utils/types";
import { Menu, Modal, openModal, closeModal, TextInput, showToast, useEffect, useState, UserStore } from "@webpack/common";
import { Button } from "@components/Button";
import { allowed, publish } from "./upload";
import type { RenderModalProps } from "@vencord/discord-types";
const key = "hc-upload-clip";
let pending: AbortController | undefined;
function cancel() { pending?.abort(); pending = undefined; }
function close() { cancel(); closeModal(key); }
function Clip({ props, id, owner }: { props: RenderModalProps; id: string; owner: string; }) {
    const [file, choose] = useState<File>(), [title, edit] = useState(""), [spoiler, setSpoiler] = useState(false);
    const [src, preview] = useState(""), [ready, loaded] = useState(false), [busy, lock] = useState(false);
    useEffect(() => {
        if (!file) return;
        const url = URL.createObjectURL(file);
        preview(url);
        return () => URL.revokeObjectURL(url);
    }, [file]);
    useEffect(() => cancel, []);
    async function send() {
        if (pending || !ready || !file) return;
        const task = pending = new AbortController();
        lock(true);
        try {
            const upload = new File([file], spoiler ? "SPOILER_clip.mp4" : "clip.mp4", { type: "video/mp4", lastModified: file.lastModified });
            await publish(id, owner, upload, { title: title.trim().slice(0, 100) || "Clip", spoiler }, task.signal);
            if (!task.signal.aborted) close();
        } catch {
            if (!task.signal.aborted) {
                lock(false);
                showToast({ text: "Cannot send clip. Check permissions, file size and Discord clip compatibility." });
            }
        } finally { if (pending === task) pending = undefined; }
    }
    return <Modal {...props} title="Send a clip" size="md">
        <div style={{ display: "grid", gap: 12 }}>
            <label>Compatible MP4 clip
                <input type="file" accept="video/mp4" disabled={busy} onChange={e => {
                    const next = e.currentTarget.files?.[0];
                    loaded(false);
                    choose(undefined);
                    preview("");
                    if (!next) return;
                    if (!/\.mp4$/i.test(next.name) || next.type !== "video/mp4" || !next.size)
                        return showToast({ text: "Choose an MP4 clip" });
                    choose(next);
                    edit(next.name.slice(0, -4).slice(0, 100));
                }}/>
            </label>
            {src && <video key={src} style={{ maxWidth: "100%", maxHeight: "34vh" }} src={src} controls
                onLoadedMetadata={e => loaded(!!e.currentTarget.videoWidth && Number.isFinite(e.currentTarget.duration))}
                onError={() => { loaded(false); showToast({ text: "This MP4 could not be previewed" }); }}/>}
            <TextInput value={title} onChange={v => edit(v.slice(0, 100))} placeholder="Clip title"/>
            <label><input type="checkbox" checked={spoiler} disabled={busy} onChange={() => setSpoiler(!spoiler)}/> Mark as spoiler</label>
            <Button disabled={!ready || busy} onClick={send}>{busy ? "Uploading…" : "Send clip to current chat"}</Button>
        </div>
    </Modal>;
}

export default definePlugin({
    name: "ClipUpload",
    description: "Preview and send compatible local MP4 clips from the attachment menu. Set a clip title and spoiler flag.",
    authors: [{ name: "qdnx, BachLe2000, pandaptable, Nyro and Jahsohsani", id: 0n }, { name: "HexCord", id: 0n }],
    tags: ["Media"],
    contextMenus: { "channel-attach"(items, { channel }) {
        if (channel && allowed(channel.id, false)) items.push(<Menu.MenuItem id="hc-clip-upload" label="Upload MP4 clip" action={() => {
            const owner = UserStore.getCurrentUser()?.id;
            if (owner) openModal(props => <Clip props={props} id={channel.id} owner={owner}/>, { modalKey: key });
        }}/>);
    } },
    flux: { CHANNEL_SELECT: close, LOGOUT: close },
    stop: close
});
