// SPDX-License-Identifier: GPL-3.0-or-later
// Based on Argon / MessageTranslate by creations and x2b. Copyright 2024–2026 Vendicated and contributors.
import { definePluginSettings } from "@api/Settings";
import definePlugin, { OptionType } from "@utils/types";
import { Menu } from "@webpack/common";
import { localModel, modelOption } from "../TestCordAI/local";
import { SelectedChannelStore, showToast, UserStore, useEffect, useState } from "@webpack/common";

const settings = definePluginSettings({
    model: modelOption,
    target: { type: OptionType.STRING, description: "Translation language.", default: "English" },
    trustedAuthors: { type: OptionType.STRING, default:"", description:"Also translate these author IDs during an author-only session, separated by commas" },
    bots: { type: OptionType.BOOLEAN, description: "Include bots.", default: false }
});

const model = localModel("hc-channel-translation");
const cache = new Map<string, { original: string; translation: string; created:number; }>();
const pending = new Map<string, string>();
const listeners = new Set<() => void>();
let scope: { channel: string; author?: string; } | undefined;
let running = false;
function publish() { listeners.forEach(fn => fn()); }
function reset() {
    scope = undefined;
    model.cancel();
    pending.clear();
    cache.clear();
    publish();
}
function select(channel: string, author?: string) {
    reset();
    if (channel !== SelectedChannelStore.getChannelId()) return;
    scope = { channel, author };
    showToast({ text: "Translating new messages locally until you change channel." });
}

async function processQueue() {
    if (running) return;
    running = true;
    try {
        while (pending.size && scope) {
            const [id, text] = pending.entries().next().value!;
            const before = scope;
            try {
                const translated = await model.run(settings.store.model,
                    "Translate the following text to " + settings.store.target + ". Output only the translation.", [{ role: "user", content: text }]);
                if (!translated || scope !== before || pending.get(id) !== text) continue;
                cache.set(id, { original: text, translation: translated, created: Date.now() });
                if (cache.size > 100) cache.delete(cache.keys().next().value!);
                publish();
            } catch {
                if (scope === before) {
                    reset();
                    showToast({ text: "Local translation stopped. Check your Ollama model and connection.", variant: "critical" });
                }
            } finally { if (before === scope && pending.get(id) === text) pending.delete(id); }
        }
    } finally { running = false; }
}

export default definePlugin({
    name: "MessageTranslate",
    cacheSize:()=>cache.size,
    pruneCache(cutoff:number){
        let count=0;
        for(const [key,value] of cache) if(value.created<cutoff){cache.delete(key);count++;}
        if(count)publish();
        return count;
    },
    description: "Show local Ollama translations of new messages from a chosen channel or author while you read.",
    authors: [{ name: "creations and x2b", id: 0n }],
    tags: ["Chat", "Utility"],
    settings,
    dependencies: ["MessageAccessoriesAPI"],
    stop() { reset(); listeners.clear(); },
    flux: {
        LOGOUT: reset,
        CHANNEL_SELECT({ channelId }) { if (channelId !== scope?.channel) reset(); },
        MESSAGE_CREATE({ message, optimistic }) {
            if (!scope || optimistic || message?.channel_id !== scope.channel || SelectedChannelStore.getChannelId() !== scope.channel) return;
            if (message.author?.id === UserStore.getCurrentUser()?.id || (scope.author && message.author?.id !== scope.author && !settings.store.trustedAuthors?.split(/[\s,]+/).includes(message.author?.id))) return;
            if (message.blocked || message.author?.bot && !settings.store.bots || !message.content?.trim() || message.content.includes("||")) return;
            if (cache.has(message.id) || pending.has(message.id) || pending.size >= 8) return;
            pending.set(message.id, message.content);
            void processQueue();
        },
        MESSAGE_DELETE({ id }) { pending.delete(id); cache.delete(id); }
    },
    contextMenus: {
        message(children, { message }) {
            if (!message || message.channel_id !== SelectedChannelStore.getChannelId()) return;
            const channel = message.channel_id;
            children.push(<Menu.MenuItem id="hc-live-local" label="Translate new messages locally" subtext="Ollama · until you leave the channel">
                <Menu.MenuItem id="hc-live-here" label="Start for this channel" action={() => select(channel)} />
                <Menu.MenuItem id="hc-live-user" label="Only this author here" action={() => select(channel, message.author.id)} />
                {scope && <Menu.MenuItem id="hc-live-stop" label="Stop and clear translations" action={reset} />}
            </Menu.MenuItem>);
        }
    },
    renderMessageAccessory({ message }) {
        const [, refresh] = useState(0);
        useEffect(() => {
            const update = () => refresh(x => x + 1);
            listeners.add(update);
            return () => { listeners.delete(update); };
        }, []);
        const hit = cache.get(message?.id);
        if (!hit || hit.original !== message.content || message.blocked) return null;
        return <p style={{ color: "var(--text-muted)", whiteSpace: "pre-wrap", overflowWrap: "anywhere" }}>Translation · {hit.translation}</p>;
    }
});
