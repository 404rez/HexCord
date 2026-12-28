// HexCord port of OpenCord / src/testcordplugins/exportDM/index.tsx
/*
 * Vencord, a Discord client mod
 * Copyright (c) 2026 Vendicated and contributors
 * SPDX-License-Identifier: GPL-3.0-or-later
 */
import definePlugin from "@utils/types";
import { Button } from "@components/Button";
import { saveFile } from "@utils/web";
import { ChannelStore, Menu, MessageStore, Modal, SelectedChannelStore, TextInput, UserStore, closeModal, openModal, showToast, useState, useStateFromStores } from "@webpack/common";

const key = "hc-export-dm";
type Row = [string, string, string, string];
export function rows(id: string): Row[] {
    const c = ChannelStore.getChannel(id);
    if (!c || ![1,3].includes(c.type)) return [];
    return (MessageStore.getMessages(id)?._array ?? []).filter(m => !m.deleted && m.author && m.state !== "SENDING")
        .map(m => [m.timestamp.toISOString(), m.author.username, m.content || "",
            (m.attachments ?? []).map(a => a.filename).join(", ")] as Row);
}
function html(text: string) {
    return text.replaceAll("&", "&amp;").replaceAll("<", "&lt;").replaceAll(">", "&gt;");
}
function csv(text: string) {
    const value = /^[\s\x00-\x1f]*[=+\-@]/.test(text) ? "'" + text : text;
    return '"' + value.replaceAll('"', '""') + '"';
}
export function transcript(data: Row[], kind: string) {
    if (kind === "csv") return "Date,Sender,Text,Files\r\n" + data.map(row => row.map(csv).join(",")).join("\r\n");
    const text = data.map(([date, name, content, files]) => date + " · " + name + "\n" + content +
        (files ? "\nFiles · " + files : "")).join("\n\n");
    if (kind !== "html") return text;
    return "<!doctype html><meta charset=utf-8><title>DM transcript</title><pre style='white-space:pre-wrap'>" + html(text) + "</pre>";
}
function open(id: string) {
    const me = UserStore.getCurrentUser()?.id;
    function Review() {
        const [query, search] = useState("");
        const [sender, filter] = useState("");
        const owner = useStateFromStores([UserStore], () => UserStore.getCurrentUser()?.id);
        if (!me || me !== owner) return null;
        const matching = () => rows(id).filter(([,name,body]) => name.toLowerCase().includes(sender.trim().toLowerCase()) &&
            body.toLowerCase().includes(query.trim().toLowerCase()));
        const count = matching().length;
        return <div>
            <p>Private local file · loaded messages only. Includes attachment names. No media or external links are fetched.</p>
            <TextInput label="Sender username" value={sender} onChange={filter}/>
            <TextInput label="Message contains" value={query} onChange={search}/>
            <p>{count} messages</p>
            {["txt", "html", "csv"].map(ext => <Button key={ext} disabled={!count} onClick={() => {
                if (me !== UserStore.getCurrentUser()?.id) return;
                const result = matching();
                if (result.length !== count) return showToast({ text: "Messages changed. Reopen to review." });
                saveFile(new File([transcript(result, ext)], "dm-transcript." + ext, { type: ext === "txt" ? "text/plain" : "text/" + ext }));
            }}>Save {ext.toUpperCase()}</Button>)}
        </div>;
    }
    openModal(props => <Modal {...props} title="Save DM transcript"><Review/></Modal>, { modalKey: key });
}
function menu(items: any[], { channel }: any) {
    if (channel && [1,3].includes(channel.type)) items.push(<Menu.MenuItem id={key} label="Save DM transcript…" action={() => open(channel.id)}/>);
}

export default definePlugin({
    name: "ExportDM",
    description: "Filter loaded direct messages by sender or text and save an offline transcript as plain text, HTML or CSV.",
    authors: [{ name: "Nightcord", id: 0n }, { name: "HexCord", id: 0n }],
    tags: ["Utility"],
    contextMenus: { "user-context": menu, "gdm-context": menu },
    toolboxActions: { "Save current DM transcript"() {
        const id = SelectedChannelStore.getChannelId();
        if (![1,3].includes(ChannelStore.getChannel(id)?.type)) return showToast({ text: "Open a DM or group first." });
        open(id);
    } },
    stop() { closeModal(key); }
});
