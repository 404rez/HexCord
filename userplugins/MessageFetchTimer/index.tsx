// SPDX-License-Identifier: GPL-3.0-or-later
// Based on Equicord / MessageFetchTimer by GroupXyz. Copyright 2024–2026 Vendicated and contributors.
import { ChatBarButton } from "@api/ChatButtons";
import { definePluginSettings } from "@api/Settings";
import definePlugin, { OptionType } from "@utils/types";
import { React, showToast } from "@webpack/common";

const settings = definePluginSettings({
    milliseconds: { type: OptionType.BOOLEAN, description: "Display milliseconds instead of seconds.", default: true },
    color: { type: OptionType.STRING, description: "Duration color, e.g. #c4c8ce.", default: "#c4c8ce" }
});

const listeners = new Set<() => void>();
let current: string | null;
let started: number | undefined;
let elapsed: number | undefined;

function subscribe(listener: () => void) {
    listeners.add(listener);
    return () => { listeners.delete(listener); };
}

function select({ channelId }: { channelId?: string | null; }) {
    current = channelId ?? null;
    started = current ? performance.now() : undefined;
    elapsed = undefined;
    listeners.forEach(fn => fn());
}

function Timer() {
    return <svg width="18" height="18" viewBox="0 0 24 24" stroke="currentColor" fill="none" strokeWidth="2" aria-hidden="true">
        <circle cx="12" cy="13" r="8" /><path d="M9 2h6m-3 6v5l3 2" />
    </svg>;
}

export default definePlugin({
    name: "MessageFetchTimer",
    description: "See the time from channel selection to message load in the composer.",
    authors: [{ name: "GroupXyz", id: 0n }],
    tags: ["Chat", "Developers"],
    dependencies: ["ChatInputButtonAPI"],
    settings,
    flux: {
        CHANNEL_SELECT: select,
        LOAD_MESSAGES_SUCCESS({ channelId }: { channelId: string; }) {
            if (current !== channelId || started === undefined) return;
            elapsed = performance.now() - started;
            started = undefined;
            listeners.forEach(fn => fn());
        },
        LOGOUT() { select({}); }
    },
    stop() {
        select({});
        listeners.clear();
    },
    chatBarButton: {
        icon: Timer,
        render({ channel, isMainChat }) {
            const { milliseconds, color } = settings.use(["milliseconds", "color"]);
            const ms = React.useSyncExternalStore(subscribe, () => channel.id === current ? elapsed : undefined);
            if (!isMainChat || ms === undefined) return null;
            const label = Math.round(ms) + " ms from channel selection until messages loaded";
            return <ChatBarButton tooltip={label} onClick={() => showToast({ text: label })}>
                <Timer /><span style={{ fontSize: 12, color }}>{milliseconds ? Math.round(ms) + " ms" : (ms / 1000).toFixed(2) + " s"}</span>
            </ChatBarButton>;
        }
    }
});
