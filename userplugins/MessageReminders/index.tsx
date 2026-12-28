/*
 * Vencord, a Discord client mod
 * Copyright (c) 2026 Vendicated and contributors
 * SPDX-License-Identifier: GPL-3.0-or-later
 */
import * as DataStore from "@api/DataStore";
import { showNotification } from "@api/Notifications";
import { Button } from "@components/Button";
import definePlugin from "@utils/types";
import type { Message, RenderModalProps } from "@vencord/discord-types";
import { ChannelStore, closeModal, Menu, Modal, NavigationRouter, openModal, showToast, UserStore, useState, useStateFromStores } from "@webpack/common";

interface Reminder {
    id: string;
    channel: string;
    guild: string;
    due: number;
}

const modalKey = "hc-reminders";
let owner: string | undefined;
let timer: ReturnType<typeof setTimeout> | undefined;
let generation = 0;
const account = () => UserStore.getCurrentUser()?.id;
const key = () => "hc-reminders:" + owner;
const active = (token: number) => token === generation && !!owner && owner === account();

function jump(r: Reminder) {
    NavigationRouter.transitionTo("/channels/" + r.guild + "/" + r.channel + "/" + r.id);
}

async function refresh() {
    clearTimeout(timer);
    const token = ++generation;
    if (!active(token)) return;
    try {
        const list = await DataStore.get<Reminder[]>(key()) ?? [];
        if (!active(token) || !list.length) return;
        const due = list.filter(r => r.due <= Date.now());
        if (!due.length) {
            const next = list.reduce((time, r) => Math.min(time, r.due), Infinity);
            timer = setTimeout(refresh, Math.max(1, next - Date.now()));
            return;
        }
        const fired: Reminder[] = [];
        await DataStore.update<Reminder[]>(key(), (items = []) => {
            if (!active(token)) return items;
            return items.filter(row => {
                if (!due.some(r => r.id === row.id && r.due === row.due)) return true;
                fired.push(row);
                return false;
            });
        });
        if (!active(token)) return;
        const recipient = owner;
        for (const reminder of fired) {
            void showNotification({
                title: "Message reminder", noPersist: true, body: "Click to return to the message.",
                onClick: () => { if (owner === recipient && account() === recipient) jump(reminder); }
            }).catch(() => showToast({ text: "Message reminder due." }));
        }
        void refresh();
    } catch {
        if (active(token)) {
            showToast({ text: "Could not read reminders. Retrying in one minute.", variant: "critical" });
            timer = setTimeout(refresh, 60000);
        }
    }
}

function sync() {
    if (owner === account()) return;
    owner = account();
    closeModal(modalKey);
    void refresh();
}

async function change(id: string, message?: Message, due = 0) {
    const recipient = owner;
    if (!recipient || recipient !== account()) return false;
    try {
        await DataStore.update<Reminder[]>(key(), (items = []) => {
            const next = items.filter(r => r.id !== id);
            if (message) next.push({
                id, channel: message.channel_id, guild: ChannelStore.getChannel(message.channel_id)?.guild_id || "@me", due
            });
            return next;
        });
        if (owner !== recipient) return false;
        void refresh();
        showToast({ text: message ? "Reminder set for " + new Date(due).toLocaleString() : "Reminder canceled." });
        return true;
    } catch {
        showToast({ text: "Could not change reminder.", variant: "critical" });
        return false;
    }
}

function Panel({ props, items, user }: { props: RenderModalProps; items: Reminder[]; user: string; }) {
    const [list, set] = useState(items);
    const current = useStateFromStores([UserStore], account);
    if (user !== current) return null;
    return <Modal {...props} title="Message reminders" size="md">
        {!list.length && <p style={{ color: "var(--text-muted)" }}>Right-click a message to set a reminder.</p>}
        {list.map(r => <div key={r.id} style={{ display: "flex", gap: 8, marginBottom: 10, color: "var(--text-normal)" }}>
            <div style={{ flex: 1 }}>{ChannelStore.getChannel(r.channel)?.name || "Conversation"} · {new Date(r.due).toLocaleString()}</div>
            <Button size="small" onClick={() => { jump(r); props.onClose(); }}>Jump</Button>
            <Button size="small" variant="secondary" onClick={async () => {
                if (await change(r.id)) set(prev => prev.filter(item => item.id !== r.id));
            }}>Cancel</Button>
        </div>)}
    </Modal>;
}

async function open() {
    const user = owner;
    if (!user) return;
    try {
        const items = (await DataStore.get<Reminder[]>(key()) ?? []).sort((a, b) => a.due - b.due);
        if (user === owner) openModal(props => <Panel {...{ props, items, user }} />, { modalKey });
    } catch {
        showToast({ text: "Could not load reminders.", variant: "critical" });
    }
}

export function nextHour(hour: number, tomorrow: boolean) {
    const date = new Date();
    date.setHours(hour, 0, 0, 0);
    if (tomorrow || date.getTime() <= Date.now()) date.setDate(date.getDate() + 1);
    return date.getTime();
}

export default definePlugin({
    name: "MessageReminders",
    description: "Right-click a message to set or review local reminders. Click a notification to return to the message.",
    authors: [{ name: "SirPhantom89 (TestCord)", id: 0n }],
    tags: ["Chat", "Utility"],
    contextMenus: {
        message(children, { message }) {
            if (!message?.id) return;
            children.push(<Menu.MenuItem id="hc-remind" label="Remind me">
                {[5, 30, 60, 180].map(min => <Menu.MenuItem key={min} id={"hc-delay-" + min} label={"In " + min + " minutes"}
                    action={() => change(message.id, message, Date.now() + min * 60000)} />)}
                <Menu.MenuItem id="hc-evening" label="Next 6 PM" action={() => change(message.id, message, nextHour(18, false))} />
                <Menu.MenuItem id="hc-morning" label="Tomorrow at 9 AM" action={() => change(message.id, message, nextHour(9, true))} />
                <Menu.MenuItem id="hc-manage-reminders" label="View reminders" action={open} />
            </Menu.MenuItem>);
        }
    },
    toolboxActions: { "View reminders": open },
    start() { UserStore.addChangeListener(sync); sync(); },
    stop() {
        UserStore.removeChangeListener(sync);
        generation++;
        owner = undefined;
        clearTimeout(timer);
        closeModal(modalKey);
    }
});
