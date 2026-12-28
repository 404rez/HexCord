/*
 * Equicord adaptation for HexCord
 * Copyright (c) 2026 Vendicated and contributors
 * SPDX-License-Identifier: GPL-3.0-or-later
 */
import { Button } from "@components/Button";
import { openUserProfile } from "@utils/discord";
import type { Role } from "@vencord/discord-types";
import { closeModal, GuildMemberStore, GuildRoleStore, Modal, openModal, TextInput, UserStore, useState } from "@webpack/common";
import type { ComponentType, ReactNode } from "react";
import definePlugin from "@utils/types";

const modalKey = "hc-role-members";
export function members(guild: string, role: string, term: string) {
    return GuildMemberStore.getMembers(guild).filter(m => m.roles.includes(role)).map(m => ({
        id: m.userId, name: m.nick || UserStore.getUser(m.userId)?.username || m.userId
    })).filter(m => m.name.toLowerCase().includes(term.toLowerCase()));
}
function List({ guild, role }: { guild: string; role: Role; }) {
    const [query, search] = useState("");
    const list = members(guild, role.id, query);
    return <>
        <TextInput autoFocus aria-label="Filter members" value={query} onChange={search} />
        <p style={{ color: "var(--text-muted)" }}>{list.length} cached matches · showing up to 100</p>
        {list.slice(0, 100).map(m => <Button key={m.id} variant="secondary" onClick={() => {
            closeModal(modalKey);
            openUserProfile(m.id);
        }}>{m.name}</Button>)}
    </>;
}
function trigger(guild: string, role: Role, content: ReactNode) {
    if (!guild || !role) return content;
    function open() {
        openModal(props => <Modal {...props} title={role.name}><List guild={guild} role={role} /></Modal>, { modalKey });
    }
    return <div role="button" tabIndex={0} style={{ cursor: "pointer" }} onClick={open} onKeyDown={e => {
        if (e.key === "Enter" || e.key === " ") { e.preventDefault(); open(); }
    }}>{content}</div>;
}

export default definePlugin({
    name: "ClickableRoles",
    description: "Click a profile role or member-list role heading to browse cached members and open profiles.",
    authors: [{ name: "prism", id: 0n }],
    tags: ["Utility", "Shortcuts"],
    patches: [
        {
            find: "#{intl::zr0Y5R::raw}",
            replacement: {
                match: /(\.colorString\?\?\i;)return(.*?enableTooltip:!1\}\)\}\):null,\i\]\}\))/,
                replace: "$1return $self.wrapRolePill(arguments[0],()=>$2)"
            }
        },
        {
            find: 'tutorialId:"whos-online"',
            replacement: {
                match: /(\i\.\i),\{(?=\.\.\.\i,key:`section-)/g,
                replace: "$self.RoleGroup,{Original:$1,"
            }
        }
    ],
    RoleGroup({ Original, ...props }: { Original: ComponentType<{ id: string; guildId: string; }>; id: string; guildId: string; }) {
        const role = GuildRoleStore.getRole(props.guildId, props.id);
        const row = <Original {...props} />;
        return role ? trigger(props.guildId, role, row) : row;
    },
    wrapRolePill(props: { role: Role; guildId: string; }, render: () => ReactNode) {
        return trigger(props.guildId, props.role, render());
    },
    stop() { closeModal(modalKey); }
});
