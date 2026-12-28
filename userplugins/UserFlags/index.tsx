/*
 * Vencord, a Discord client mod
 * Copyright (c) 2026 Vendicated and contributors
 * SPDX-License-Identifier: GPL-3.0-or-later
 */
// HexCord adaptation of TestCord · src/testcordplugins/userflags/index.tsx
import definePlugin from "@utils/types";
import * as DataStore from "@api/DataStore";
import { Button } from "@components/Button";
import { closeModal, Menu, Modal, openModal, React, showToast, TextInput, UserStore, useState, useStateFromStores } from "@webpack/common";
import type { RenderModalProps } from "@vencord/discord-types";

const colors = { Info: "#458bd4", Warning: "#d68820", Danger: "#dc4545", Positive: "#37a461" };
type Flag = { kind: keyof typeof colors; text: string; };
type Flags = Record<string, Flag>;
const modalKey = "hc-user-flags";
let revision = 0;
let flags: Flags = {};
const listeners = new Set<() => void>();
function subscribe(listener: () => void) {
    listeners.add(listener);
    return () => { listeners.delete(listener); };
}
function publish(next: Flags) {
    flags = next;
    listeners.forEach(listener => listener());
}
function Label({ id }: { id: string; }) {
    const flag = React.useSyncExternalStore(subscribe, () => owner && owner === account() ? flags[id] : undefined);
    return flag ? <small style={{ borderInlineStart: "3px solid " + colors[flag.kind], paddingInlineStart: 6 }}>{flag.kind} · {flag.text}</small> : null;
}
let owner: string | undefined;
const account = () => UserStore.getCurrentUser()?.id;
function clear() {
    revision++;
    owner = undefined;
    publish({});
    closeModal(modalKey);
}
async function load() {
    clear();
    const id = account();
    if (!id) return;
    const token = revision;
    try {
        const data = await DataStore.get<Flags>("hc-flags:" + id);
        if (revision !== token || id !== account()) return;
        owner = id;
        publish(data ?? {});
    } catch { showToast({ text: "Could not load user flags.", variant: "critical" }); }
}
export async function save(id: string, value?: Flag) {
    if (!owner || owner !== account()) return false;
    const token = revision;
    try {
        let data: Flags = {};
        await DataStore.update<Flags>("hc-flags:" + owner, (old = {}) => {
            const next = { ...old };
            if (value) next[id] = value;
            else delete next[id];
            data = next;
            return next;
        });
        if (token !== revision || account() !== owner) return false;
        publish(data);
        return true;
    } catch {
        showToast({ text: "Could not save this label.", variant: "critical" });
        return false;
    }
}
function Editor({ id, props }: { id: string; props: RenderModalProps; }) {
    const [text, edit] = useState(flags[id]?.text ?? "");
    const [kind, pick] = useState<Flag["kind"]>(flags[id]?.kind ?? "Info");
    const me = useStateFromStores([UserStore], account);
    if (me !== owner) return null;
    return <Modal {...props} title="Local user label" size="md">
        <TextInput autoFocus aria-label="Label" value={text} onChange={v => edit(v.slice(0, 60))}/>
        <div style={{ display: "flex", flexWrap: "wrap", gap: 6, marginBlock: 12 }}>
            {(Object.keys(colors) as Flag["kind"][]).map(k =>
                <Button key={k} aria-pressed={k === kind} variant={k === kind ? "primary" : "secondary"} onClick={() => pick(k)}>{k}</Button>)}
        </div>
        <Button disabled={!text.trim()} onClick={async () => { if (await save(id, { kind, text: text.trim() })) props.onClose(); }}>Save</Button>
        {flags[id] && <Button onClick={async () => { if (await save(id)) props.onClose(); }}>Remove</Button>}
    </Modal>;
}

export default definePlugin({
    name: "UserFlags",
    description: "Attach a colored local label to a user from their context menu. Appears under their messages.",
    authors: [{ name: "x2b", id: 0n }, { name: "HexCord", id: 0n }],
    tags: ["Chat", "Utility"],
    dependencies: ["MessageAccessoriesAPI"],
    start: load,
    stop: clear,
    flux: { LOGOUT: clear, CONNECTION_OPEN: load },
    contextMenus: {
        "user-context"(children, { user }) {
            if (user && owner && owner === account()) children.push(<Menu.MenuItem id="hc-flag" label="Edit local label"
                action={() => openModal(props => <Editor props={props} id={user.id}/>, { modalKey })}/>);
        }
    },
    renderMessageAccessory({ message }) {
        return message?.author?.id ? <Label id={message.author.id}/> : null;
    }
});
