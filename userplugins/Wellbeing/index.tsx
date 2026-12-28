/*
 * Kittycord adaptation for HexCord
 * Copyright (c) 2025 Vendicated and contributors
 * SPDX-License-Identifier: GPL-3.0-or-later
 */
import * as DataStore from "@api/DataStore";
import { definePluginSettings } from "@api/Settings";
import { Button } from "@components/Button";
import { closeModal, Modal, openModal, showToast, UserStore, useStateFromStores } from "@webpack/common";
import definePlugin, { OptionType } from "@utils/types";

interface Day { date: string; minutes: number; sent: number; }
const settings = definePluginSettings({
    interval: { type: OptionType.NUMBER, description: "Focused minutes before suggesting a break. Zero disables prompts.", min: 0, max: 480, default: 90 }
});
const account = () => UserStore.getCurrentUser()?.id;
const modalKey = "hc-wellbeing";
let timer: ReturnType<typeof setInterval>;
let generation = 0;
let consecutive = 0;
let lastUser: string | undefined;
export function bump(days: Day[] = [], field: "minutes" | "sent", date: string) {
    const today = days.find(d => d.date === date) ?? { date, minutes: 0, sent: 0 };
    return [{ ...today, [field]: today[field] + 1 }, ...days.filter(d => d.date !== date)].slice(0, 14);
}
function report() {
    showToast({ text: "Unable to update local activity statistics.", variant: "critical" });
}
function count(field: "minutes" | "sent") {
    const id = account();
    if (!id) return;
    const date = new Date().toLocaleDateString("sv-SE");
    void DataStore.update<Day[]>("hc-wellbeing:" + id, days => bump(days, field, date)).catch(report);
}
function tick() {
    if (lastUser !== account()) consecutive = 0;
    lastUser = account();
    if (!lastUser || !document.hasFocus() || document.visibilityState !== "visible") {
        consecutive = 0;
        return;
    }
    count("minutes");
    if (settings.store.interval && ++consecutive >= settings.store.interval) {
        consecutive = 0;
        showToast({ text: "Time for a short break? Rest your eyes or stretch." });
    }
}
async function open() {
    const owner = account();
    const token = generation;
    if (!owner) return;
    const key = "hc-wellbeing:" + owner;
    try {
        const days = await DataStore.get<Day[]>(key) ?? [];
        if (token !== generation || owner !== account()) return;
        function Stats() {
            const user = useStateFromStores([UserStore], account);
            return user !== owner ? null : <div style={{ color: "var(--text-normal)" }}>
                <p>Up to 14 active days on this device. Minutes are sampled while Discord has focus.</p>
                <table style={{ width: "100%", margin: "14px 0", textAlign: "left" }}>
                    <thead><tr><th>Date</th><th>Minutes</th><th>Messages</th></tr></thead>
                    <tbody>{days.map(d => <tr key={d.date}><td>{d.date}</td><td>{d.minutes}</td><td>{d.sent}</td></tr>)}</tbody>
                </table>
                <Button variant="dangerSecondary" onClick={async () => {
                    try { await DataStore.del(key); closeModal(modalKey); } catch { report(); }
                }}>Clear local statistics</Button>
            </div>;
        }
        openModal(props => <Modal {...props} title="Wellbeing"><Stats /></Modal>, { modalKey });
    } catch { report(); }
}

export default definePlugin({
    name: "Wellbeing",
    description: "Review daily focused minutes and sent message counts, set break prompts and clear local statistics.",
    authors: [{ name: "Kittycord", id: 0n }],
    tags: ["Utility", "Shortcuts"],
    settings,
    settingsAboutComponent: () => <Button onClick={open}>View activity</Button>,
    toolboxActions: { "View activity": open },
    flux: {
        MESSAGE_CREATE({ message, optimistic }) {
            if (!optimistic && message?.author?.id && message.author.id === account()) count("sent");
        }
    },
    start() { timer = setInterval(tick, 60000); },
    stop() {
        clearInterval(timer);
        generation++;
        lastUser = undefined;
        consecutive = 0;
        closeModal(modalKey);
    }
});
