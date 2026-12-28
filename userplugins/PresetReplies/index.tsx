/*
 * Kittycord, a Discord client mod
 * Copyright (c) 2026 Vendicated and contributors
 * SPDX-License-Identifier: GPL-3.0-or-later
 */
import { ChatBarButton } from "@api/ChatButtons";
import * as DataStore from "@api/DataStore";
import { Button } from "@components/Button";
import { PencilIcon } from "@components/Icons";
import { insertTextIntoChatInputBox } from "@utils/discord";
import definePlugin from "@utils/types";
import type { RenderModalProps } from "@vencord/discord-types";
import { closeModal, Modal, openModal, SelectedChannelStore, showToast, TextInput, UserStore, useState, useStateFromStores } from "@webpack/common";

interface Preset {
    id: string;
    title: string;
    category: string;
    text: string;
    favorite: boolean;
}

const account = () => UserStore.getCurrentUser()?.id;
const modalKey = "hc-replies";
let generation = 0;
const fields = /\{([^{}\n]{1,60})\}/g;
export function names(text: string) {
    return [...new Set(Array.from(text.matchAll(fields), match => match[1].trim()))].filter(Boolean);
}
export function fill(text: string, values: Record<string, string>) {
    return text.replace(fields, (match, key: string) => Object.hasOwn(values, key.trim()) ? values[key.trim()].trim() || match : match);
}
export function matching(items: Preset[], query: string) {
    const normalize = (s: string) => s.normalize("NFKD").replace(/\p{M}/gu, "").toLowerCase();
    const words = normalize(query).trim().split(/\s+/);
    return items.filter(p => words.every(w => normalize([p.title, p.category, p.text].join(" ")).includes(w)))
        .sort((a, b) => Number(b.favorite) - Number(a.favorite));
}

function Panel({ props, items, owner, channel }: { props: RenderModalProps; items: Preset[]; owner: string; channel: string; }) {
    const [list, set] = useState(items);
    const [query, search] = useState("");
    const [draft, edit] = useState<Preset>();
    const [selected, select] = useState<Preset>();
    const [values, update] = useState<Record<string, string>>({});
    const [busy, lock] = useState(false);
    const current = useStateFromStores([UserStore], account);
    if (owner !== current) return null;
    async function save(p: Preset, remove = false) {
        if (busy || owner !== account()) return;
        lock(true);
        try {
            let next: Preset[] = [];
            await DataStore.update<Preset[]>("hc-replies:" + owner, (old = []) => {
                next = old.filter(item => item.id !== p.id);
                if (!remove) next.unshift(p);
                return next;
            });
            set(next);
            edit(undefined);
        } catch {
            showToast({ text: "Could not save your replies.", variant: "critical" });
        } finally {
            lock(false);
        }
    }
    function insert(text: string) {
        if (owner !== account() || channel !== SelectedChannelStore.getChannelId())
            return showToast({ text: "Reopen replies in the current channel.", variant: "critical" });
        insertTextIntoChatInputBox(text);
        props.onClose();
    }
    const row = { display: "flex", gap: 8, flexWrap: "wrap" as const, marginTop: 8 };
    return <Modal {...props} title="Preset replies" size="md">
        <div style={{ display: "grid", gap: 10, color: "var(--text-normal)", overflowWrap: "anywhere" }}>
            {draft ? <>
                <TextInput autoFocus label="Title" value={draft.title} maxLength={80} onChange={title => edit({ ...draft, title })} />
                <TextInput label="Category" value={draft.category} maxLength={30} onChange={category => edit({ ...draft, category })} />
                <textarea aria-label="Reply text" rows={6} value={draft.text} maxLength={4000} placeholder="Use {name} for a fill-in field"
                    style={{ color: "var(--text-normal)", background: "var(--background-secondary)", padding: 10 }}
                    onChange={e => edit({ ...draft, text: e.currentTarget.value })} />
                <div style={row}>
                    <Button disabled={busy || !draft.text.trim() || !draft.title.trim()} onClick={() => save(draft)}>Save</Button>
                    <Button variant="secondary" onClick={() => edit(undefined)}>Back</Button>
                </div>
            </> : selected ? <>
                {names(selected.text).map(name => <TextInput key={name} label={name} value={Object.hasOwn(values, name) ? values[name] : ""}
                    onChange={value => update(old => ({ ...old, [name]: value }))} />)}
                <p style={{ whiteSpace: "pre-wrap" }}>{fill(selected.text, values)}</p>
                <div style={row}>
                    <Button onClick={() => insert(fill(selected.text, values))}>Insert</Button>
                    <Button variant="secondary" onClick={() => select(undefined)}>Back</Button>
                </div>
            </> : <>
                <TextInput autoFocus aria-label="Search replies" placeholder="Search title, category or text" value={query} onChange={search} />
                <Button onClick={() => edit({ id: crypto.randomUUID(), title: "", category: "General", text: "", favorite: false })}>New reply</Button>
                {matching(list, query).map(p => <article key={p.id}>
                    <strong>{p.title}</strong> · {p.category}
                    <p>{p.text.slice(0, 140)}</p>
                    <div style={row}>
                        <Button size="small" onClick={() => {
                            if (!names(p.text).length) return insert(p.text);
                            update({});
                            select(p);
                        }}>{names(p.text).length ? "Fill in" : "Insert"}</Button>
                        <Button size="small" variant="secondary" onClick={() => edit(p)}>Edit</Button>
                        <Button size="small" variant="secondary" disabled={busy} onClick={() => save({ ...p, favorite: !p.favorite })}>{p.favorite ? "Unstar" : "Star"}</Button>
                        <Button size="small" variant="dangerSecondary" disabled={busy} onClick={() => save(p, true)}>Delete</Button>
                    </div>
                </article>)}
            </>}
        </div>
    </Modal>;
}

async function open(channel: string) {
    const owner = account();
    const token = generation;
    if (!owner) return;
    try {
        const items = await DataStore.get<Preset[]>("hc-replies:" + owner) ?? [];
        if (owner === account() && token === generation)
            openModal(props => <Panel {...{ props, items, owner, channel }} />, { modalKey });
    } catch {
        if (token === generation) showToast({ text: "Could not load replies.", variant: "critical" });
    }
}

export default definePlugin({
    name: "PresetReplies",
    description: "Save favorite replies with categories and fill-in fields. Insert from the composer without sending.",
    authors: [{ name: "slowlytom", id: 981236725705748521n }],
    tags: ["Chat", "Utility"],
    dependencies: ["ChatInputButtonAPI"],
    chatBarButton: {
        icon: PencilIcon,
        render: ({ channel, isMainChat }) => isMainChat ? (
            <ChatBarButton tooltip="Preset replies" onClick={() => open(channel.id)}>
                <PencilIcon width={20} height={20} />
            </ChatBarButton>
        ) : null
    },
    stop() { generation++; closeModal(modalKey); }
});
