// HexCord port of TestCord / src/testcordplugins/punishmentcommands/index.tsx
/*
 * Vencord, a Discord client mod
 * Copyright (c) 2026 Vendicated and contributors
 * SPDX-License-Identifier: GPL-3.0-or-later
 */
import definePlugin, { OptionType } from "@utils/types";
import { definePluginSettings } from "@api/Settings";
import { Button } from "@components/Button";
import { insertTextIntoChatInputBox } from "@utils/discord";
import { ChannelStore, Menu, Modal, SelectedChannelStore, TextInput, UserStore, closeModal, openModal, showToast, useState } from "@webpack/common";

const settings = definePluginSettings({
    command: { type: OptionType.STRING, default: "!mute", description: "Single bot command prefix and name" },
    guilds: { type: OptionType.STRING, default: "", description: "Allowed server IDs, comma separated. Blank allows all servers." },
    durations: { type: OptionType.STRING, default: "5m,30m,1h,1d", description: "Duration choices, comma separated" }
});
const key = "hc-moderation-draft";
export function build(id: string, duration: string, reason: string) {
    const prefix = settings.store.command.trim();
    if (!/^[!?.\/$-][\w-]{1,24}$/.test(prefix) || !/^\d{1,20}$/.test(id) || !/^[1-9]\d{0,4}[smhdw]$/.test(duration)) return "";
    return [prefix, id, duration, reason.trim().replace(/[\r\n@]/g, " ").slice(0, 200)].join(" ").trim();
}
function menu(items: any[], { user, guildId }: any) {
    const channel = SelectedChannelStore.getChannelId();
    const server = ChannelStore.getChannel(channel)?.guild_id;
    const owner = UserStore.getCurrentUser()?.id;
    const allowed = settings.store.guilds.split(",").map(x => x.trim()).filter(Boolean);
    if (!user || !owner || user.id === owner || !server || (guildId && guildId !== server) || (allowed.length && !allowed.includes(server))) return;
    function Panel() {
        const presets = settings.store.durations.split(",").map(s => s.trim()).filter(Boolean).slice(0, 10);
        const [reason, explain] = useState("");
        const [duration, set] = useState(presets[0] ?? "");
        const text = build(user.id, duration, reason);
        return <div style={{ display: "grid", gap: 8 }}><div>{presets.map((x, i) =>
            <Button key={i} variant="secondary" onClick={() => set(x)}>{x}</Button>)}</div>
            <TextInput label="Duration" value={duration} onChange={set}/>
            <TextInput label="Reason" value={reason} onChange={explain}/>
            <p>{text || "Check the duration and command prefix."}</p>
            <Button disabled={!text} onClick={() => {
                closeModal(key);
                if (channel !== SelectedChannelStore.getChannelId() || owner !== UserStore.getCurrentUser()?.id)
                    return showToast({ text: "Channel or account changed." });
                insertTextIntoChatInputBox(text);
            }}>Insert in composer</Button>
        </div>;
    }
    items.push(<Menu.MenuItem id={key} label="Moderation command…" action={() => openModal(props =>
        <Modal {...props} title={user.username}><Panel /></Modal>, { modalKey: key })}/>);
}

export default definePlugin({
    name: "PunishmentCommands",
    description: "Prepare a moderation bot command with a member, duration and reason in your current channel draft.",
    authors: [{ name: "x2b", id: 0n }, { name: "HexCord", id: 0n }],
    tags: ["Servers"],
    settings,
    contextMenus: { "user-context": menu },
    stop() { closeModal(key); }
});
