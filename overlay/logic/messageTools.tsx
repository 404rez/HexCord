// SPDX-License-Identifier: GPL-3.0-or-later
import { addContextMenuPatch, removeContextMenuPatch, type NavContextMenuPatchCallback } from "@api/ContextMenu";
import { addMessageAccessory, removeMessageAccessory } from "@api/MessageAccessories";
import { updateMessage } from "@api/MessageUpdater";
import { Menu, React } from "@webpack/common";

const tools = new Map<string, NavContextMenuPatchCallback>();
const listeners = new Map<string, Set<() => void>>();
const id = "hexcord-message-tools";
type Preview = { owner: string; messageId: string; original: string; output: string; };
let active: Preview | undefined;

function update(next?: Preview) {
    const previous = active;
    active = next;
    for (const key of new Set([previous?.messageId, next?.messageId])) {
        if (key) listeners.get(key)?.forEach(refresh => refresh());
    }
}

// A preview belongs to one message. No transforms run during ordinary scrolling.
export function previewText(owner: string, channelId: string, messageId: string, original: string, output: string) {
    if (!tools.has(owner) || !messageId || !output) return;
    update({ owner, messageId, original, output });
    // Messages already on screen before the first tool was enabled have no accessory yet.
    if (channelId && !listeners.has(messageId)) updateMessage(channelId, messageId);
}

function Accessory({ message }: Record<string, any>) {
    const key: string = message?.id;
    const subscribe = React.useCallback((refresh: () => void) => {
        if (!key) return () => {};
        const group = listeners.get(key) ?? new Set<() => void>();
        group.add(refresh);
        listeners.set(key, group);
        return () => {
            group.delete(refresh);
            if (!group.size) listeners.delete(key);
        };
    }, [key]);
    const value = React.useSyncExternalStore(subscribe, () => active?.messageId === key ? active : undefined);
    if (!value || message?.blocked || value.original !== message?.content) return null;
    return <aside style={{ color: "var(--text-normal)", overflowWrap: "anywhere", whiteSpace: "pre-wrap" }}>
        <button type="button" style={{ color: "var(--text-link)" }} onClick={() => update()}>Dismiss {value.owner} preview</button>
        <div>{value.output}</div>
    </aside>;
}

const patch: NavContextMenuPatchCallback = (children, props) => {
    if (!props?.message || props.message.blocked) return;
    const items: typeof children = [];
    for (const [name, render] of tools) {
        try { render(items, props); }
        catch { console.error("HexCord failed to build menu for " + name); }
    }
    if (items.length > 40) {
        const groups: typeof children = [];
        for (let i = 0; i < items.length; i += 20) {
            const part = items.slice(i, i + 20);
            const first = String(part[0]?.props.label ?? "").split(" · ")[0];
            groups.push(<Menu.MenuItem id={id + "-" + i} label={first + " … (" + part.length + ")"}>{part}</Menu.MenuItem>);
        }
        children.push(<Menu.MenuItem id={id} label="HexCord text tools">{groups}</Menu.MenuItem>);
    } else if (items.length) children.push(<Menu.MenuItem id={id} label="HexCord text tools">{items}</Menu.MenuItem>);
};

export function registerMessageTool(name: string, render: NavContextMenuPatchCallback) {
    if (tools.has(name)) throw Error("Duplicate message tool");
    if (!tools.size) {
        addContextMenuPatch("message", patch);
        addMessageAccessory(id, Accessory);
    }
    tools.set(name, render);
    return () => {
        if (tools.get(name) !== render) return;
        tools.delete(name);
        if (active?.owner === name) update();
        if (!tools.size) {
            removeContextMenuPatch("message", patch);
            removeMessageAccessory(id);
        }
    };
}
