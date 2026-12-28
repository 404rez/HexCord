/*
 * Endcord adaptation for HexCord
 * Copyright (c) 2026 Vendicated and contributors
 * SPDX-License-Identifier: GPL-3.0-or-later
 */
import { ApplicationCommandInputType, ApplicationCommandOptionType, findOption, sendBotMessage } from "@api/Commands";
import * as DataStore from "@api/DataStore";
import { showNotification } from "@api/Notifications";
import { Button } from "@components/Button";
import { closeModal, Modal, openModal, showToast, UserStore } from "@webpack/common";
import definePlugin from "@utils/types";

interface Reminder { text: string; time: number; id: string; }
const units: Record<string, number> = { m: 60000, h: 3600000, d: 86400000 };
const modalKey = "hc-text-reminders";
const account = () => UserStore.getCurrentUser()?.id;
let user: string | undefined;
let timer: ReturnType<typeof setTimeout>;
let sequence = 0;
const key = () => "hc-text-reminders:" + user;
function failure() {
    showToast({ text: "Unable to process local reminders.", variant: "critical" });
}
async function schedule() {
    clearTimeout(timer);
    const token = ++sequence;
    if (!user || user !== account()) return;
    try {
        const list = await DataStore.get<Reminder[]>(key()) ?? [];
        if (token !== sequence || !list.length) return;
        const next = list.reduce((t, item) => Math.min(t, item.time), Infinity);
        const delay = next - Date.now();
        if (delay > 0) {
            timer = setTimeout(schedule, Math.min(2147483647, delay));
            return;
        }
        let due: Reminder[] = [];
        await DataStore.update<Reminder[]>(key(), (items = []) => {
            if (token !== sequence) return items;
            const now = Date.now();
            due = items.filter(item => item.time <= now);
            return items.filter(item => item.time > now);
        });
        if (token !== sequence || user !== account()) return;
        for (const reminder of due)
            void showNotification({ title: "Reminder", body: reminder.text, noPersist: true }).catch(failure);
        void schedule();
    } catch {
        if (token === sequence) {
            failure();
            timer = setTimeout(schedule, 60000);
        }
    }
}
function sync() {
    if (user === account()) return;
    user = account();
    closeModal(modalKey);
    void schedule();
}
async function cancel(id: string) {
    if (!user || account() !== user) return;
    try {
        await DataStore.update<Reminder[]>(key(), (items = []) => items.filter(item => item.id !== id));
        closeModal(modalKey);
        void schedule();
    } catch { failure(); }
}
async function manage() {
    const owner = user;
    if (!owner) return;
    try {
        const items = await DataStore.get<Reminder[]>(key()) ?? [];
        if (owner !== user) return;
        openModal(props => <Modal {...props} title="Text reminders">
            <div style={{ color: "var(--text-normal)" }}>
                {!items.length && "No reminders scheduled."}
                {items.map(item => <article key={item.id} style={{ marginBottom: 10, overflowWrap: "anywhere" }}>
                    <p>{new Date(item.time).toLocaleString()} · {item.text}</p>
                    <Button size="small" variant="secondary" onClick={() => cancel(item.id)}>Cancel reminder</Button>
                </article>)}
            </div>
        </Modal>, { modalKey });
    } catch { failure(); }
}

export default definePlugin({
    name: "RemindMe",
    description: "/remindme creates a personal text notification after a delay in minutes, hours or days.",
    authors: [{ name: "rootpoi", id: 0n }, { name: "ewlle", id: 0n }],
    tags: ["Utility", "Shortcuts"],
    dependencies: ["CommandsAPI"],
    settingsAboutComponent: () => <Button onClick={manage}>View and cancel reminders</Button>,
    toolboxActions: { "View text reminders": manage },
    start() { UserStore.addChangeListener(sync); sync(); },
    stop() {
        UserStore.removeChangeListener(sync);
        clearTimeout(timer);
        user = undefined;
        sequence++;
        closeModal(modalKey);
    },
    commands: [{
        name: "remindme",
        description: "Schedule a local notification. Its text can appear on your desktop.",
        inputType: ApplicationCommandInputType.BUILT_IN,
        options: [
            { name: "amount", description: "Delay", type: ApplicationCommandOptionType.INTEGER, required: true },
            { name: "unit", description: "Unit", type: ApplicationCommandOptionType.STRING, required: true,
                choices: ["minutes", "hours", "days"].map(name => ({ name, label: name, value: name[0] })) },
            { name: "text", description: "Reminder text", type: ApplicationCommandOptionType.STRING, required: true }
        ],
        execute: async (args, ctx) => {
            const amount = findOption<number>(args, "amount", 0);
            const unit = findOption<string>(args, "unit", "");
            const text = findOption<string>(args, "text", "").trim();
            const time = Date.now() + amount * units[unit];
            const owner = user;
            if (!owner || owner !== account() || !text || amount <= 0 || !Number.isSafeInteger(time) || time > 8.64e15) {
                sendBotMessage(ctx.channel.id, { content: "Enter reminder text and a valid positive delay." });
                return;
            }
            try {
                await DataStore.update<Reminder[]>(key(), (items = []) => [...items, { text, time, id: crypto.randomUUID() }]);
                if (owner !== user) return;
                void schedule();
                sendBotMessage(ctx.channel.id, { content: "Reminder scheduled for <t:" + Math.floor(time / 1000) + ":f>." });
            } catch { failure(); }
        }
    }]
});
