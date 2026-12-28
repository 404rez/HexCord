// SPDX-License-Identifier: GPL-3.0-or-later
// Based on Argon / MessageLoggerEnhanced by Aria and keircn. Copyright 2024–2026 Vendicated and contributors.
import { Button } from "@components/Button";
import definePlugin from "@utils/types";
import type { RenderModalProps } from "@vencord/discord-types";
import { closeModal, Menu, Modal, openModal, useState } from "@webpack/common";

const key = "hc-edit-diff";
function close() { closeModal(key); }
export function changes(before: string, after: string) {
    const units = new Intl.Segmenter();
    const a = Array.from(units.segment(before), t => t.segment);
    const b = Array.from(units.segment(after), t => t.segment);
    let same = 0, end = 0;
    while (same < Math.min(a.length, b.length) && a[same] === b[same]) same++;
    while (end < Math.min(a.length, b.length) - same && a[a.length - end - 1] === b[b.length - end - 1]) end++;
    return {
        start: a.slice(0, same).join(""), end: a.slice(a.length - end).join(""),
        removed: a.slice(same, a.length - end).join(""), added: b.slice(same, b.length - end).join("")
    };
}
function Panel({ props, versions }: { props: RenderModalProps; versions: string[]; }) {
    const [index, set] = useState(versions.length - 1);
    const [original, toggle] = useState(false);
    const diff = changes(versions[original ? 0 : index - 1], versions[index]);
    return <Modal {...props} title={"Edit " + index + " of " + (versions.length - 1)} size="md">
        <p style={{ whiteSpace: "pre-wrap", overflowWrap: "anywhere", color: "var(--text-normal)", marginBlock: 16 }}>
            {diff.start}<del style={{ color: "var(--text-danger)" }}>{diff.removed}</del>
            <ins style={{ color: "var(--text-positive)" }}>{diff.added}</ins>{diff.end}
        </p>
        <div style={{ display: "flex", flexWrap: "wrap", gap: 6 }}>
            <Button disabled={index === 1} onClick={() => set(index - 1)}>Previous</Button>
            <Button disabled={index === versions.length - 1} onClick={() => set(index + 1)}>Next</Button>
            <Button onClick={() => toggle(!original)}>Compare with {original ? "previous" : "earliest loaded"}</Button>
        </div>
    </Modal>;
}

export default definePlugin({
    name: "MessageLoggerEnhanced",
    description: "Compare revisions of a loaded message with highlighted edits. Requires existing MessageLogger history.",
    authors: [{ name: "Aria and keircn", id: 0n }],
    tags: ["Chat", "Utility"],
    stop: close,
    flux: { LOGOUT: close },
    contextMenus: {
        message(children, { message }) {
            if (!message || message.deleted || message.blocked || !message.editHistory?.length) return;
            const versions = [...message.editHistory.map(edit => edit.content), message.content];
            if (versions.some(s => typeof s !== "string" || s.includes("||"))) return;
            children.push(<Menu.MenuItem id="hc-edit-diff" label="Compare edits"
                action={() => openModal(props => <Panel {...{ props, versions }} />, { modalKey: key })} />);
        }
    }
});
