// HexCord port of TestCord / src/testcordplugins/muteunmuteservers/index.tsx
/*
 * Vencord, a Discord client mod
 * Copyright (c) 2026 Vendicated and contributors
 * SPDX-License-Identifier: GPL-3.0-or-later
 */
import definePlugin from "@utils/types";
import { Button } from "@components/Button";
import { findByPropsLazy } from "@webpack";
import { GuildStore, Menu, Modal, UserGuildSettingsStore, UserStore, closeModal, openModal, showToast, useRef, useState } from "@webpack/common";

const updater = findByPropsLazy("updateGuildNotificationSettings");
const key = "hc-mute-servers";
let generation = 0;
let release: (() => void) | undefined;
function cancel() { generation++; release?.(); }
function delay() {
    return new Promise<void>(resolve => {
        const timer = setTimeout(finish, 600);
        function finish() { clearTimeout(timer); release = undefined; resolve(); }
        release = finish;
    });
}
export function candidates(mute: boolean) {
    return Object.values(GuildStore.getGuilds()).filter(g => !!UserGuildSettingsStore.isMuted(g.id) !== mute);
}
function open(mute: boolean) {
    const owner = UserStore.getCurrentUser()?.id;
    cancel();
    const token = generation;
    const rows = candidates(mute);
    function Review() {
        const [ids, set] = useState(rows.map(g => g.id));
        const [busy, lock] = useState(false);
        const running = useRef(false);
        async function apply() {
            if (running.current || !owner) return;
            running.current = true;
            lock(true);
            let count = 0;
            try {
                for (const id of ids) {
                    if (generation !== token || owner !== UserStore.getCurrentUser()?.id) return;
                    if (!GuildStore.getGuild(id) || !!UserGuildSettingsStore.isMuted(id) === mute) continue;
                    await updater.updateGuildNotificationSettings(id, { muted: mute, mute_config: null });
                    count++;
                    if (generation !== token || owner !== UserStore.getCurrentUser()?.id) return;
                    if (id !== ids.at(-1)) await delay();
                }
                showToast({ text: "Requested changes for " + count + " servers." });
                if (token === generation) closeModal(key);
            } catch { showToast({ text: "Stopped after " + count + " requests.", variant: "critical" }); }
            finally { running.current = false; lock(false); }
        }
        return <div>
            <p>Changes affect notifications on all devices. Closing stops remaining changes.</p>
            <Button disabled={busy} onClick={() => set(ids.length ? [] : rows.map(g => g.id))}>{ids.length ? "Clear selection" : "Select all"}</Button>
            {rows.map(g => <label key={g.id} style={{ display: "block", padding: 5 }}>
                <input type="checkbox" disabled={busy} checked={ids.includes(g.id)} onChange={e =>
                    set(e.target.checked ? [...ids, g.id] : ids.filter(id => id !== g.id))}/>{g.name}
            </label>)}
            <Button disabled={busy || !ids.length} onClick={apply}>{mute ? "Mute " : "Unmute "}{ids.length} servers</Button>
        </div>;
    }
    openModal(props => <Modal {...props} title="Server notifications"><Review/></Modal>,
        { modalKey: key, onCloseCallback: () => { if (token === generation) cancel(); } });
}

export default definePlugin({
    name: "MuteUnmuteServers",
    description: "Review server mute states and mute or unmute selected servers together.",
    authors: [{ name: "TestCord contributors", id: 0n }, { name: "HexCord", id: 0n }],
    tags: ["Servers"],
    toolboxActions: { "Mute servers…": () => open(true), "Unmute servers…": () => open(false) },
    contextMenus: { "guild-context"(items) {
        items.push(<Menu.MenuItem id={key} label="Server notification manager">
            <Menu.MenuItem id="hc-mute-many" label="Mute servers…" action={() => open(true)}/>
            <Menu.MenuItem id="hc-unmute-many" label="Unmute servers…" action={() => open(false)}/>
        </Menu.MenuItem>);
    } },
    stop() { cancel(); closeModal(key); }
});
