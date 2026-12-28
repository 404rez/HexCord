// SPDX-License-Identifier: GPL-3.0-or-later
// Based on OpenCord / LocalMessageEditor by nobody. Copyright 2024–2026 Vendicated and contributors.
import definePlugin from "@utils/types";
import { Menu, useEffect, useState } from "@webpack/common";

const copies = new Map<string, string>();
const subscribers = new Map<string, Set<() => void>>();
function setCopy(id: string, text?: string) {
    copies.delete(id);
    if (text !== undefined) copies.set(id, text);
    if (copies.size > 100) setCopy(copies.keys().next().value!);
    subscribers.get(id)?.forEach(fn => fn());
}
function clear() {
    copies.clear();
    subscribers.forEach(group => group.forEach(fn => fn()));
}

export default definePlugin({
    name: "LocalMessageEditor",
    description: "Preview a clearly labeled local rewrite below a message for this session.",
    authors: [{ name: "nobody", id: 0n }],
    tags: ["Chat", "Utility"],
    dependencies: ["MessageAccessoriesAPI"],
    stop() {
        clear();
        subscribers.clear();
    },
    flux: { LOGOUT: clear, MESSAGE_DELETE({ id }) { setCopy(id); } },
    contextMenus: {
        message(children, { message }) {
            if (!message?.content || message.blocked || message.content.includes("||")) return;
            children.push(<Menu.MenuItem id="hc-local-edit" label={copies.has(message.id) ? "Remove local rewrite" : "Rewrite local copy"}
                action={() => setCopy(message.id, copies.has(message.id) ? undefined : message.content)} />);
        }
    },
    renderMessageAccessory({ message }) {
        const id = message?.id;
        const [, refresh] = useState(0);
        useEffect(() => {
            if (!id) return;
            const update = () => refresh(x => x + 1);
            const group = subscribers.get(id) ?? new Set();
            subscribers.set(id, group);
            group.add(update);
            return () => {
                group.delete(update);
                if (!group.size) subscribers.delete(id);
            };
        }, [id]);
        if (!copies.has(id) || message?.blocked) return null;
        return <label style={{ display: "block", color: "var(--text-muted)" }}>Local rewrite · only visible to you
            <textarea rows={3} maxLength={4000} style={{ display: "block", width: "100%", color: "var(--text-normal)", background: "var(--background-secondary)" }}
                value={copies.get(id)} onChange={event => setCopy(id, event.currentTarget.value)} />
        </label>;
    }
});
