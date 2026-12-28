// HexCord port of TestCord / src/testcordplugins/RandomNick/index.tsx
/*
 * Vencord, a Discord client mod
 * Copyright (c) 2026 Vendicated and contributors
 * SPDX-License-Identifier: GPL-3.0-or-later
 */
import definePlugin, { OptionType } from "@utils/types";
import { definePluginSettings } from "@api/Settings";
import { Button } from "@components/Button";
import { GuildStore, Menu, Modal, PermissionStore, PermissionsBits, RestAPI, UserStore, closeModal, openModal, showToast, useState } from "@webpack/common";

const settings = definePluginSettings({
    length: { type: OptionType.NUMBER, default: 10, description: "Nickname length (2–32)" },
    symbols: { type: OptionType.BOOLEAN, default: false, description: "Include punctuation" }
});
const key = "hc-random-nick";
export function nickname() {
    const chars = "abcdefghijklmnopqrstuvwxyzABCDEFGHIJKLMNOPQRSTUVWXYZ0123456789" + (settings.store.symbols ? "_.!+-" : "");
    return Array.from({ length: Math.min(32, Math.max(2, settings.store.length || 10)) }, () =>
        chars[Math.floor(Math.random() * chars.length)]).join("");
}
function menu(items: any[], { guild }: any) {
    const owner = UserStore.getCurrentUser()?.id;
    const can = () => guild && GuildStore.getGuild(guild.id) && PermissionStore.can(PermissionsBits.CHANGE_NICKNAME, guild);
    if (!owner || !can()) return;
    function Preview() {
        const [name, change] = useState(nickname);
        return <div><p>{name}</p>
            <Button variant="secondary" onClick={() => change(nickname())}>Reroll</Button>
            <Button onClick={async () => {
                if (owner !== UserStore.getCurrentUser()?.id || !can()) return;
                closeModal(key);
                try {
                    await RestAPI.patch({ url: "/guilds/" + guild.id + "/members/@me", body: { nick: name } });
                    showToast({ text: "Nickname changed." });
                } catch { showToast({ text: "Could not change nickname.", variant: "critical" }); }
            }}>Apply nickname</Button>
        </div>;
    }
    items.push(<Menu.MenuItem id={key} label="Random nickname…" action={() => openModal(props =>
        <Modal {...props} title={guild.name}><Preview /></Modal>, { modalKey: key })}/>);
}

export default definePlugin({
    name: "RandomNick",
    description: "Preview and apply a random nickname on a selected server. Choose a length and alphabet.",
    authors: [{ name: "Harris", id: 0n }, { name: "HexCord", id: 0n }],
    tags: ["Servers"],
    settings,
    contextMenus: { "guild-context": menu, "guild-header-popout": menu },
    stop() { closeModal(key); }
});
