/*
 * Vencord, a Discord client mod
 * Copyright (c) 2024 Vendicated and contributors
 * SPDX-License-Identifier: GPL-3.0-or-later
 */
import { ChatBarButton } from "@api/ChatButtons";
import { PlusIcon } from "@components/Icons";
import definePlugin from "@utils/types";
import type { RenderModalProps } from "@vencord/discord-types";
import { ChannelActionCreators, closeModal, Modal, openModal, TextInput, UserStore, useState } from "@webpack/common";

const modalKey = "hc-open-conversation";

export function validRecipient(id: string) {
    return /^[1-9]\d{16,19}$/.test(id) && BigInt(id) <= 0xffffffffffffffffn && id !== UserStore.getCurrentUser()?.id;
}

function Conversation(props: RenderModalProps) {
    const [value, setValue] = useState("");
    const [error, setError] = useState("");
    const [busy, setBusy] = useState(false);
    async function submit() {
        if (busy) return;
        const id = value.trim();
        if (!validRecipient(id)) return setError("Enter another user's numeric Discord ID.");
        setBusy(true);
        try {
            await ChannelActionCreators.openPrivateChannel(id);
            props.onClose();
        } catch {
            setError("Discord could not open this conversation. Check the user ID.");
            setBusy(false);
        }
    }
    return <Modal {...props} title="Open a direct message" actions={[
        { text: "Cancel", variant: "secondary", onClick: props.onClose },
        { text: busy ? "Opening…" : "Open", variant: "primary", onClick: submit }
    ]}>
        <TextInput autoFocus aria-label="Discord user ID" value={value} onChange={setValue} placeholder="Discord user ID"
            onKeyDown={e => { if (e.key === "Enter") void submit(); }} />
        {error && <p role="alert" style={{ color: "var(--text-danger)" }}>{error}</p>}
    </Modal>;
}

function open() {
    openModal(props => <Conversation {...props} />, { modalKey });
}

export default definePlugin({
    name: "DirectMessageOpener",
    authors: [{ name: "SirPhantom89 (TestCord)", id: 0n }],
    tags: ["Chat", "Utility"],
    description: "Open a direct message by user ID from the composer. No message is sent.",
    dependencies: ["ChatInputButtonAPI"],
    chatBarButton: {
        icon: PlusIcon,
        render: ({ isMainChat }) => isMainChat ? (
            <ChatBarButton tooltip="Open DM by user ID" onClick={open}>
                <PlusIcon width={20} height={20} />
            </ChatBarButton>
        ) : null
    },
    toolboxActions: { "Open DM by user ID": open },
    stop() { closeModal(modalKey); }
});
