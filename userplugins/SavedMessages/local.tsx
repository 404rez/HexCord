// SPDX-License-Identifier: GPL-3.0-or-later
import * as DataStore from "@api/DataStore";
import { Button } from "@components/Button";
import { closeModal, Modal, NavigationRouter, openModal, showToast, TextInput, UserStore, useState, useStateFromStores } from "@webpack/common";

export interface Item { id: string; text: string; label: string; path?: string; }
export function shelf(key: string, title: string, limit: number, compose = false) {
    let generation = 0;
    async function write(id: string, item?: Item) {
        const owner = UserStore.getCurrentUser()?.id;
        if (!owner) return;
        try {
            let next: Item[] | undefined;
            await DataStore.update<Item[]>(key + ":" + owner, (old = []) => {
                const remaining = old.filter(x => x.id !== id);
                return next = item ? [item, ...remaining].slice(0, limit) : remaining;
            });
            return next;
        } catch { showToast({ text: "Could not update local records.", variant: "critical" }); }
    }
    async function open() {
        const owner = UserStore.getCurrentUser()?.id;
        if (!owner) return;
        const token = ++generation;
        try {
            const initial = await DataStore.get<Item[]>(key + ":" + owner) ?? [];
            if (token !== generation || owner !== UserStore.getCurrentUser()?.id) return;
            function Panel() {
                const account = useStateFromStores([UserStore], () => UserStore.getCurrentUser()?.id);
                const [rows, update] = useState(initial);
                const [query, search] = useState("");
                const [draft, type] = useState("");
                const [size, expand] = useState(50);
                const [visible, reveal] = useState<string[]>([]);
                if (account !== owner) return null;
                async function change(id: string, item?: Item) {
                    if (owner !== UserStore.getCurrentUser()?.id || token !== generation) return;
                    const next = await write(id, item);
                    if (next) { update(next); if (item) type(""); }
                }
                const matches = rows.filter(x => (x.label + " " + x.text).toLowerCase().includes(query.trim().toLowerCase()));
                return <div style={{ display: "grid", gap: 10, color: "var(--text-normal)", overflowWrap: "anywhere", userSelect: "text" }}>
                    {compose && <div>
                        <TextInput label="Send to yourself locally" value={draft} maxLength={4000} onChange={type} />
                        <Button disabled={!draft.trim()} onClick={() => {
                            const id = crypto.randomUUID();
                            change(id, { id, label: new Date().toLocaleString(), text: draft });
                        }}>Save locally</Button>
                    </div>}
                    <TextInput label={"Search " + rows.length + " local entries · newest " + limit + " kept"} value={query} onChange={search} />
                    {matches.slice(0, size).map(x => <div key={x.id}>
                        <strong>{x.label}</strong>
                        {x.text.includes("||") && !visible.includes(x.id)
                            ? <Button size="small" onClick={() => reveal([...visible, x.id])}>Reveal spoiler</Button>
                            : <p style={{ whiteSpace: "pre-wrap" }}>{x.text}</p>}
                        {x.path && <Button size="small" onClick={() => { closeModal(key); NavigationRouter.transitionTo(x.path!); }}>Jump</Button>}
                        <Button size="small" variant="secondary" onClick={() => change(x.id)}>Remove</Button>
                    </div>)}
                    {matches.length > size && <Button onClick={() => expand(size + 50)}>Show more</Button>}
                </div>;
            }
            openModal(props => <Modal {...props} title={title}><Panel /></Modal>, { modalKey: key });
        } catch { showToast({ text: "Could not open local records.", variant: "critical" }); }
    }
    return { write, open, stop() { generation++; closeModal(key); } };
}
