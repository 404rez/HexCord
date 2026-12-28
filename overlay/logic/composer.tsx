// SPDX-License-Identifier: GPL-3.0-or-later
import { addMessagePreSendListener, MessageSendListener, removeMessagePreSendListener } from "@api/MessageEvents";
import { ConfirmModal } from "@components/ConfirmModal";
import { closeModal, FluxDispatcher, openModal, showToast, UserStore } from "@webpack/common";

interface Steps {
    guard(text: string): boolean;
    links(text: string): string;
    grammar(text: string): string;
    expand(text: string): string;
    sign(text: string, limit: number, guild: boolean): string;
    filter(text: string): string;
    warn(text: string): string;
    first(channel: string): string;
}

const steps: Partial<Steps> = {};
let visit: string | null = null;
let confirmed = false;
let revision = 0;
let cancelPrompt: (() => void) | undefined;

function invalidate() {
    revision++;
    const cancel = cancelPrompt;
    cancelPrompt = undefined;
    cancel?.();
}

function select({ channelId }: { channelId?: string | null; }) {
    if (visit === channelId) return;
    visit = channelId ?? null;
    confirmed = false;
    invalidate();
}

function ask(reason: string) {
    return new Promise<boolean>(resolve => {
        const key = openModal(props => (
            <ConfirmModal {...props}
                title="Check before sending"
                subtitle={reason}
                confirmText="Send message" cancelText="Go back" variant="primary"
                onConfirm={() => resolve(true)}
                onCancel={() => resolve(false)}
                onCloseCallback={() => resolve(false)}
            />
        ));
        cancelPrompt = () => {
            resolve(false);
            closeModal(key);
        };
    });
}

// One listener keeps output independent of activation order. Commit only after
// approval so a rejected send leaves the message object unchanged.
const send: MessageSendListener = async (id, message, _options, props) => {
    const cancel = { cancel: true };
    if (cancelPrompt) return cancel;
    try {
        const original = message.content ?? "";
        const limit = UserStore.getCurrentUser()?.premiumType === 2 ? 4000 : 2000;
        let text = original;
        if (text.trim()) {
            if (steps.guard?.(text)) return cancel;
            text = steps.expand?.(text) ?? text;
            text = steps.links?.(text) ?? text;
            text = steps.grammar?.(text) ?? text;
            text = steps.sign?.(text, limit, !!props?.channel?.guild_id) ?? text;
            text = steps.filter?.(text) ?? text;
            if (text !== original && steps.guard?.(text)) return cancel;
            if (!text.trim() || (text.length > limit && text.length > original.length)) {
                showToast({ text: "Message cancelled. Check the length and composer rules.", variant: "critical" });
                return cancel;
            }
        }

        const name = props?.channel?.name?.trim();
        const label = name ? (props.channel.guild_id ? "#" : "") + name : "this conversation";
        const first = confirmed && visit === id ? "" : steps.first?.(label);
        const reason = [first, steps.warn?.(text)].filter(Boolean).join(" ");
        if (reason) {
            const before = revision;
            try {
                if (!await ask(reason) || revision !== before) return cancel;
                if (first && (visit === id || visit === null)) {
                    visit = id;
                    confirmed = true;
                }
            } finally {
                if (before === revision) cancelPrompt = undefined;
            }
        }
        if (original !== text) message.content = text;
    } catch {
        showToast({ text: "Composer checks failed. Message cancelled.", variant: "critical" });
        return cancel;
    }
};

export function composer<K extends keyof Steps>(key: K, handler: Steps[K]) {
    return {
        start() {
            if (steps[key]) return;
            invalidate();
            if (!Object.keys(steps).length) {
                FluxDispatcher.subscribe("CHANNEL_SELECT", select);
                addMessagePreSendListener(send);
            }
            steps[key] = handler;
        },
        stop() {
            if (!steps[key]) return;
            delete steps[key];
            invalidate();
            if (key === "first") confirmed = false;
            if (!Object.keys(steps).length) {
                removeMessagePreSendListener(send);
                FluxDispatcher.unsubscribe("CHANNEL_SELECT", select);
                visit = null;
            }
        }
    };
}
