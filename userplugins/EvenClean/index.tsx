// SPDX-License-Identifier: GPL-3.0-or-later
// Based on evencord / EvenClean by EvenCord. Copyright 2024–2026 Vendicated and contributors.
import { definePluginSettings } from "@api/Settings";
import definePlugin, { OptionType } from "@utils/types";
import { Button } from "@components/Button";
import { ConfirmModal } from "@components/ConfirmModal";
import type { RenderModalProps } from "@vencord/discord-types";
import { closeModal, Menu, MessageStore, Modal, openModal, RestAPI, SelectedChannelStore, showToast, TextInput, UserStore, useState, useStateFromStores } from "@webpack/common";

const settings = definePluginSettings({
    files: { type: OptionType.BOOLEAN, description: "Include messages with attachments in the review.", default: false }
});
const key = "hc-clean-review", confirm = key + "-confirm";
let session = 0;
function close() { session++; closeModal(confirm); closeModal(key); }

function Panel({ props, channel, owner, token }: { props: RenderModalProps; channel: string; owner: string; token: number; }) {
    const [query, search] = useState("");
    const [after, since] = useState("");
    const [before, until] = useState("");
    const messages = useStateFromStores([MessageStore], () => MessageStore.getMessages(channel)._array.slice());
    const rows = messages.filter(m => m.author.id === owner && m.state === "SENT" && !m.webhookId && /^\d+$/.test(m.id)
        && (settings.store.files || !m.attachments?.length) && m.content.toLowerCase().includes(query.toLowerCase())
        && (!after || m.timestamp.getTime() >= Date.parse(after)) && (!before || m.timestamp.getTime() < Date.parse(before) + 86400000));
    return <Modal {...props} title="Review your loaded messages" size="md">
        <TextInput value={query} onChange={search} placeholder="Filter by phrase" aria-label="Filter by phrase" />
        <p style={{ color: "var(--text-muted)", marginBlock: 8 }}>
            From (UTC) <input type="date" value={after} onChange={e => since(e.currentTarget.value)} />
            {" "}through <input type="date" value={before} onChange={e => until(e.currentTarget.value)} />
        </p>
        <p style={{ color: "var(--text-normal)" }}>{rows.length} matches · newest 50 shown</p>
        {rows.slice(-50).reverse().map(m => <div key={m.id} style={{ color: "var(--text-normal)", marginBlock: 14, overflowWrap: "anywhere" }}>
            <strong>{m.timestamp.toLocaleString()}</strong>
            <p>{m.content || "Attachment"} {m.attachments?.length ? "(" + m.attachments.length + " files)" : ""}</p>
            <Button variant="secondary" onClick={() => openModal(p => <ConfirmModal {...p}
                title="Permanently delete this message?" subtitle={m.content.slice(0, 100) || "This also removes attached files."}
                confirmText="Delete this message" cancelText="Keep" variant="critical"
                onConfirm={async () => {
                    const current = MessageStore.getMessage(channel, m.id);
                    if (token !== session || owner !== UserStore.getCurrentUser()?.id || current?.author.id !== owner || current.content !== m.content
                        || SelectedChannelStore.getChannelId() !== channel || current.webhookId || (!settings.store.files && current.attachments?.length))
                        return showToast({ text: "The message or conversation changed." });
                    try { await RestAPI.del({ url: "/channels/" + channel + "/messages/" + m.id }); }
                    catch { showToast({ text: "Could not delete the message.", variant: "critical" }); }
                }} />, { modalKey: confirm })}>Review deletion</Button>
        </div>)}
    </Modal>;
}
function open() {
    const owner = UserStore.getCurrentUser()?.id, channel = SelectedChannelStore.getChannelId();
    if (!owner || !channel || !/^\d+$/.test(channel)) return;
    const token = ++session;
    openModal(props => <Panel {...{ props, channel, owner, token }} />, { modalKey: key });
}

export default definePlugin({
    name: "EvenClean",
    description: "Review your loaded messages by date or phrase and confirm individual deletions.",
    authors: [{ name: "EvenCord", id: 0n }],
    tags: ["Chat", "Utility"],
    settings,
    toolboxActions: { "Review my messages": open },
    contextMenus: {
        "textarea-context"(children) { children.push(<Menu.MenuItem id="hc-clean-review" label="Review my messages" action={open} />); }
    },
    flux: { LOGOUT: close, CHANNEL_SELECT: close },
    stop: close
});
