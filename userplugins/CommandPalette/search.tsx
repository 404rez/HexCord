// SPDX-License-Identifier: GPL-3.0-or-later
import { Button } from "@components/Button";
import type { RenderModalProps } from "@vencord/discord-types";
import { closeModal, Modal, openModal, showToast, TextInput, UserStore, useState, useStateFromStores } from "@webpack/common";

export interface Entry {
    label: string;
    run: () => unknown;
    detail?: string;
}
export function searchDialog(title: string, letter: string, hint: string, search: (text: string) => Entry[]) {
    const modalKey = "hc-find-" + letter;
    function Panel({ props, owner }: { props: RenderModalProps; owner: string; }) {
        const [text, set] = useState("");
        const user = useStateFromStores([UserStore], () => UserStore.getCurrentUser()?.id);
        if (!owner || owner !== user) return null;
        const entries = search(text.trim());
        async function choose(item: Entry) {
            props.onClose();
            try { await item.run(); }
            catch { showToast({ text: "Unable to open selection.", variant: "critical" }); }
        }
        return <Modal {...props} title={title} size="md">
            <TextInput autoFocus aria-label={title} placeholder="Search" value={text} onChange={set}
                onKeyDown={e => { if (e.key === "Enter" && entries.length) void choose(entries[0]); }} />
            <p style={{ margin: "10px 0", color: "var(--text-muted)" }}>{hint}</p>
            {!entries.length && <p role="status" style={{ color: "var(--text-normal)" }}>No matching results</p>}
            {entries.map((item, i) => <div key={i} style={{ marginBottom: 8 }}>
                <Button variant="secondary" style={{ width: "100%", justifyContent: "start" }} onClick={() => choose(item)}>
                    <span style={{ overflow: "hidden", textOverflow: "ellipsis", whiteSpace: "nowrap" }}>{item.label}</span>
                </Button>
                {item.detail && <p style={{ color: "var(--text-normal)", overflowWrap: "anywhere", padding: "6px 10px" }}>{item.detail}</p>}
            </div>)}
        </Modal>;
    }
    function open() {
        const owner = UserStore.getCurrentUser()?.id;
        if (owner) openModal(props => <Panel props={props} owner={owner} />, { modalKey });
    }
    function key(e: KeyboardEvent) {
        if (e.code !== "Key" + letter || !e.altKey || !e.shiftKey || e.metaKey || e.ctrlKey || e.isComposing || e.repeat || e.defaultPrevented) return;
        e.preventDefault();
        open();
    }
    return {
        toolboxActions: { [title]: open },
        settingsAboutComponent: () => <Button onClick={open}>{title}</Button>,
        start() { window.addEventListener("keydown", key); },
        stop() { window.removeEventListener("keydown", key); closeModal(modalKey); }
    };
}
