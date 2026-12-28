// SPDX-License-Identifier: GPL-3.0-or-later
// Local adaptation of OpenCord and TestCord / StickyMessages by x2b.
// Copyright (c) 2026 Vendicated and contributors.
import * as DataStore from "@api/DataStore";
import { Button } from "@components/Button";
import { insertTextIntoChatInputBox } from "@utils/discord";
import definePlugin from "@utils/types";
import type { RenderModalProps } from "@vencord/discord-types";
import { closeModal, Menu, Modal, openModal, React, SelectedChannelStore, showToast, UserStore, useStateFromStores } from "@webpack/common";

const modalKey = "hc-sticky-editor";
const changes = new Set<() => void>();
let generation = 0;
export function storageKey(account: string, channel: string) {
    return "hc-sticky:" + account + ":" + channel;
}

function reset() {
    generation++;
    closeModal(modalKey);
}

function Editor({ props, initial, account, channel, ticket }: {
    props: RenderModalProps; initial: string; account: string; channel: string; ticket: number;
}) {
    const [text, edit] = React.useState(initial);
    const [busy, working] = React.useState(false);
    const active = () => generation === ticket && UserStore.getCurrentUser()?.id === account;
    async function save(value: string) {
        if (!active() || busy) return;
        working(true);
        try {
            const key = storageKey(account, channel);
            if (value) await DataStore.set(key, value);
            else await DataStore.del(key);
            changes.forEach(refresh => refresh());
            if (active()) props.onClose();
        } catch {
            working(false);
            if (active()) showToast({ text: "Couldn't save this sticky message.", variant: "critical" });
        }
    }
    return <Modal {...props} title="Sticky message">
        <p style={{ color: "var(--text-muted)" }}>Keep a message in this channel’s composer on this device. Only you can see it.</p>
        <textarea aria-label="Sticky message" autoFocus maxLength={2000} value={text} onChange={event => edit(event.currentTarget.value)}
            style={{ width: "100%", minHeight: 140, color: "var(--text-normal)", background: "var(--background-secondary)", marginBlock: 12, padding: 10 }} />
        <div style={{ display: "flex", gap: 8, flexWrap: "wrap" }}>
            <Button disabled={busy || !text.trim()} onClick={() => save(text.trim())}>Keep in composer</Button>
            <Button disabled={busy || !text.trim()} onClick={() => {
                if (!active() || SelectedChannelStore.getChannelId() !== channel) return;
                props.onClose();
                insertTextIntoChatInputBox(text);
            }}>Insert draft</Button>
            {initial && <Button disabled={busy} onClick={() => save("")}>Remove</Button>}
        </div>
    </Modal>;
}

async function open(channel: string) {
    const account = UserStore.getCurrentUser()?.id;
    if (!account) return;
    const ticket = ++generation;
    try {
        const initial = await DataStore.get<string>(storageKey(account, channel)) ?? "";
        if (ticket !== generation || account !== UserStore.getCurrentUser()?.id) return;
        openModal(props => <Editor {...{ props, initial, channel, account, ticket }} />, { modalKey });
    } catch {
        if (ticket === generation) showToast({ text: "Couldn't read this sticky message.", variant: "critical" });
    }
}

function Pin() {
    return <svg width="16" height="16" aria-hidden="true" viewBox="0 0 24 24" stroke="currentColor" strokeWidth="2" fill="none">
        <path d="M6 3h12l-2 8 4 4H4l4-4zM12 15v7" />
    </svg>;
}

function Sticky({ account, channel }: { account: string; channel: string; }) {
    const [text, setText] = React.useState("");
    React.useEffect(() => {
        let version = 0;
        function refresh() {
            const ticket = ++version;
            DataStore.get<string>(storageKey(account, channel)).then(value => {
                if (version === ticket) setText(value ?? "");
            }).catch(() => { if (version === ticket) setText(""); });
        }
        changes.add(refresh);
        refresh();
        return () => { version++; changes.delete(refresh); };
    }, [account, channel]);
    if (!text) return null;
    return <button type="button" aria-label={"Edit sticky message: " + text} title={text} onClick={() => open(channel)}
        style={{ display: "flex", alignItems: "center", gap: 4, color: "var(--text-link)", background: "transparent" }}>
        <Pin /><span style={{ maxWidth: "min(14vw, 150px)", whiteSpace: "nowrap", overflow: "hidden", textOverflow: "ellipsis" }}>{text}</span>
    </button>;
}

export default definePlugin({
    name: "StickyMessages",
    description: "Right-click the composer to keep a channel message visible locally, edit it or reuse it as a draft.",
    authors: [{ name: "x2b", id: 0n }],
    tags: ["Chat", "Utility"],
    dependencies: ["ChatInputButtonAPI"],
    contextMenus: {
        "textarea-context"(children, { channel }) {
            const id = channel?.id ?? SelectedChannelStore.getChannelId();
            if (id) children.push(<Menu.MenuItem id="hc-sticky-editor" label="Edit sticky message" action={() => open(id)} />);
        }
    },
    chatBarButton: {
        icon: Pin,
        render({ isMainChat, channel }) {
            const account = useStateFromStores([UserStore], () => UserStore.getCurrentUser()?.id);
            return account && isMainChat ? <Sticky key={storageKey(account, channel.id)} account={account} channel={channel.id} /> : null;
        }
    },
    flux: { LOGOUT: reset, CHANNEL_SELECT: reset },
    stop() { reset(); changes.clear(); }
});
