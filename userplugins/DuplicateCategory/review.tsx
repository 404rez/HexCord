// SPDX-License-Identifier: GPL-3.0-or-later
import { Button } from "@components/Button";
import { closeModal, Modal, openModal, showToast, TextInput, UserStore, useRef, useState } from "@webpack/common";

interface Review {
    title: string;
    destination: string;
    initial: string;
    summary: string;
    submit: (name: string, permissions: boolean) => Promise<void>;
}
export function reviewDialog(modalKey: string) {
    let generation = 0;
    function open(info: Review) {
        const owner = UserStore.getCurrentUser()?.id;
        const token = ++generation;
        function ReviewPanel({ close }: { close: () => void; }) {
            const [name, rename] = useState((info.initial + " copy").slice(0, 100));
            const [copy, toggle] = useState(true);
            const [busy, lock] = useState(false);
            const pending = useRef(false);
            async function create() {
                if (pending.current || !name.trim() || token !== generation || !owner || owner !== UserStore.getCurrentUser()?.id) return;
                pending.current = true;
                lock(true);
                try {
                    await info.submit(name.trim(), copy);
                    if (token === generation) {
                        showToast({ text: "Created in " + info.destination + "." });
                        close();
                    }
                } catch {
                    pending.current = false;
                    lock(false);
                    if (token === generation) showToast({ text: "Could not create the copy. Check your permissions and the original item.", variant: "critical" });
                }
            }
            return <div style={{ display: "grid", gap: 12, color: "var(--text-normal)" }}>
                <p>Server · {info.destination}</p>
                <TextInput autoFocus label="New name" maxLength={100} value={name} onChange={rename} />
                <label><input type="checkbox" checked={copy} onChange={e => toggle(e.target.checked)} /> Copy permissions</label>
                <p>{info.summary}</p>
                <Button disabled={busy || !name.trim()} onClick={create}>{busy ? "Creating…" : "Create on server"}</Button>
                <Button variant="secondary" disabled={busy} onClick={close}>Cancel</Button>
            </div>;
        }
        openModal(props => <Modal {...props} title={info.title}><ReviewPanel close={props.onClose} /></Modal>, { modalKey });
    }
    return { open, stop() { generation++; closeModal(modalKey); } };
}
