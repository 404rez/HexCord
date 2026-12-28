// HexCord adaptation of nightcord · src/nightcordplugins/addNickname/index.tsx
/*
 * Nightcord, a Discord client mod
 * Copyright (c) 2026 Vendicated and contributors
 * SPDX-License-Identifier: GPL-3.0-or-later
 */
import definePlugin, { OptionType } from "@utils/types";
import { definePluginSettings } from "@api/Settings";
import { Button } from "@components/Button";
import { closeModal, Menu, Modal, openModal, TextInput, UserStore, useState } from "@webpack/common";
import type { RenderModalProps } from "@vencord/discord-types";
const settings = definePluginSettings({
    aliases: { type: OptionType.CUSTOM, default: {} as Record<string, string> },
    messages: { type: OptionType.BOOLEAN, default: true, description: "Show beside message authors" },
    members: { type: OptionType.BOOLEAN, default: true, description: "Show on member rows" }
});
const key = "hc-local-alias";
const account = () => UserStore.getCurrentUser()?.id;
function Editor({ target, ...props }: RenderModalProps & { target: string; }) {
    const [value, edit] = useState(settings.store.aliases[target] ?? "");
    function save(text: string) {
        if (!target.startsWith(account() + ":")) return;
        const next = { ...settings.store.aliases };
        if (text.trim()) next[target] = text.trim().slice(0, 40);
        else delete next[target];
        settings.store.aliases = next;
        closeModal(key);
    }
    return <Modal {...props} title="Local nickname" size="sm">
        <TextInput autoFocus maxLength={40} aria-label="Local nickname" value={value} onChange={edit}/>
        <Button onClick={() => save(value)}>Save</Button> <Button onClick={() => save("")}>Remove</Button>
    </Modal>;
}
function Label({ id }: { id?: string; }) {
    const label = settings.use(["aliases"]).aliases[account() + ":" + id];
    return label ? <span title="Local nickname" style={{ color: "var(--text-muted)" }}> ({label})</span> : null;
}

export default definePlugin({
    name: "AddNickname",
    description: "Assign persistent local names from user menus and show them beside messages and members.",
    authors: [{ name: "Nightcord", id: 0n }, { name: "HexCord", id: 0n }],
    tags: ["Utility"],
    settings,
    dependencies: ["MemberListDecoratorsAPI", "MessageDecorationsAPI"],
    contextMenus: { "user-context": (children, { user }) => {
        if (!account() || !user?.id) return;
        const target = account() + ":" + user.id;
        children.push(<Menu.MenuItem id={key} label="Edit local nickname"
            action={() => openModal(props => <Editor {...props} target={target}/>, { modalKey: key })}/>);
    } },
    renderMessageDecoration: ({ message }) => settings.store.messages ? <Label id={message?.author?.id}/> : null,
    renderMemberListDecorator: ({ user }) => settings.store.members ? <Label id={user?.id}/> : null,
    stop() { closeModal(key); }
});
