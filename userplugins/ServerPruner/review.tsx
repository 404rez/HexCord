// SPDX-License-Identifier: GPL-3.0-or-later
import { Button } from "@components/Button";
import { closeModal, Modal, openModal, showToast, TextInput, UserStore, useRef, useState, useStateFromStores } from "@webpack/common";

export interface Entry { id: string; label: string; detail: string; }
export function review(key: string, title: string, action: string, list: () => Entry[], execute: (id: string) => Promise<void>) {
    let generation = 0;
    function open() {
        const owner = UserStore.getCurrentUser()?.id;
        const token = ++generation;
        function Panel() {
            const current = useStateFromStores([UserStore], () => UserStore.getCurrentUser()?.id);
            const [rows, update] = useState(list);
            const [query, search] = useState("");
            const [selected, select] = useState<Entry>();
            const [busy, lock] = useState(false);
            const pending = useRef(false);
            if (!owner || owner !== current) return null;
            async function apply(item: Entry) {
                if (pending.current || token !== generation || owner !== UserStore.getCurrentUser()?.id) return;
                pending.current = true;
                lock(true);
                try {
                    const live = list().find(x => x.id === item.id);
                    if (!live || live.label !== item.label) throw Error();
                    await execute(item.id);
                    update(old => old.filter(x => x.id !== item.id));
                    select(undefined);
                } catch { showToast({ text: "Unable to apply change. Reopen this panel to refresh.", variant: "critical" }); }
                finally { pending.current = false; lock(false); }
            }
            const matches = rows.filter(r => (r.label + " " + r.id + " " + r.detail).toLowerCase().includes(query.trim().toLowerCase()));
            return <div style={{ color: "var(--text-normal)", display: "grid", gap: 10, overflowWrap: "anywhere" }}>
                {selected ? <div>
                    <p>{action} · {selected.label} ({selected.id})?</p>
                    <p>{selected.detail}</p>
                    <Button disabled={busy} variant="secondary" onClick={() => select(undefined)}>Cancel</Button>
                    <Button disabled={busy} onClick={() => apply(selected)}>Confirm · {action}</Button>
                </div> : <div>
                    <TextInput label="Search by name, ID or details" value={query} onChange={search} />
                    <p>Showing {Math.min(100, matches.length)} of {matches.length} matches</p>
                    {matches.slice(0, 100).map(row => <div key={row.id} style={{ marginBlock: 12 }}>
                        <strong>{row.label}</strong> · {row.detail}
                        <Button size="small" variant="secondary" onClick={() => select(row)}>{action}…</Button>
                    </div>)}
                </div>}
            </div>;
        }
        openModal(props => <Modal {...props} title={title}><Panel /></Modal>, { modalKey: key });
    }
    return { open, stop() { generation++; closeModal(key); } };
}
