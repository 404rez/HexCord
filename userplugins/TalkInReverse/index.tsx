// SPDX-License-Identifier: GPL-3.0-or-later
// Adapted from Equicord / TalkInReverse by Tolgchu. Copyright (c) 2023 Vendicated and contributors.
import { ChatBarButton } from "@api/ChatButtons";
import definePlugin from "@utils/types";
import { React } from "@webpack/common";

const listeners = new Set<() => void>();
let active = "";
const segmenter = new Intl.Segmenter(undefined, { granularity: "grapheme" });
const subscribe = (listener: () => void) => {
    listeners.add(listener);
    return () => { listeners.delete(listener); };
};
function select(channel = "") {
    if (active === channel) return;
    active = channel;
    listeners.forEach(refresh => refresh());
}

function Icon() {
    return <svg width="20" height="20" viewBox="0 0 20 20" stroke="currentColor" fill="none" strokeWidth="1.7" aria-hidden="true">
        <path d="M18 6H3m4-4L3 6l4 4m-5 4h15m-4-4 4 4-4 4" />
    </svg>;
}

export default definePlugin({
    name: "TalkInReverse",
    description: "Toggle automatic grapheme reversal for plain messages in this channel from the composer. Changing channels resets it.",
    authors: [{ name: "Tolgchu", id: 0n }],
    tags: ["Chat", "Fun"],
    dependencies: ["ChatInputButtonAPI", "MessageEventsAPI"],
    chatBarButton: {
        icon: Icon,
        render({ isMainChat, channel }) {
            const enabled = React.useSyncExternalStore(subscribe, () => active === channel?.id);
            if (!isMainChat || !channel?.id) return null;
            return <ChatBarButton tooltip={(enabled ? "Disable" : "Enable") + " reverse typing"}
                buttonProps={{ "aria-pressed": enabled }} onClick={() => select(enabled ? "" : channel.id)}>
                <span style={{ color: enabled ? "var(--text-positive)" : "currentColor" }}><Icon /></span>
            </ChatBarButton>;
        }
    },
    onBeforeMessageSend(id, message, _options, props) {
        const { content } = message;
        if (!active || active !== id || !content || content !== props?.content || props.hasAttachments || props.hasStickers) return;
        if (/^\s*[/!>]|https?:\/\/|www\.|[\x60@<>*_|~]|:\w+:|\u2063/i.test(content)) return;
        const output = Array.from(segmenter.segment(content), part => part.segment).reverse().join("");
        if (!/^\s*[/!>]|https?:\/\/|www\./i.test(output)) message.content = output;
    },
    flux: { CHANNEL_SELECT: () => select(), LOGOUT: () => select() },
    stop() { select(); }
});
