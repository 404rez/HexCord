// HexCord adaptation of Esharq · src/equicordplugins/personalAnalytics/index.tsx
/*
 * Vencord, a Discord client mod
 * Copyright (c) 2026 Vendicated and contributors
 * SPDX-License-Identifier: GPL-3.0-or-later
 */

import * as DataStore from "@api/DataStore";
import { Button } from "@components/Button";
import definePlugin from "@utils/types";
import { MessageStore, showToast, UserStore, VoiceStateStore, useEffect, useState } from "@webpack/common";

type Counts = { messages: number; given: number; received: number; voice: number; };
type History = Record<string, Counts>;
let started = 0;
let owner = "";
let changes: History = {};
let timer: ReturnType<typeof setInterval> | undefined;
const day = (t: number) => new Date(t).toLocaleDateString("sv-SE");
const empty = (): Counts => ({ messages: 0, given: 0, received: 0, voice: 0 });
const current = (t = Date.now()) => changes[day(t)] ??= empty();
const key = (id: string) => "hc-personal-analytics-" + id;

function voice(active: boolean) {
    const now = Date.now();
    while (started && started < now) {
        const midnight = new Date(started);
        midnight.setHours(24, 0, 0, 0);
        const end = Math.min(now, midnight.getTime());
        current(started).voice += end - started;
        started = end;
    }
    started = active ? now : 0;
}

async function flush() {
    if (!owner || !Object.keys(changes).length) return;
    const pending = changes;
    changes = {};
    await DataStore.update<History>(key(owner), old => {
        const rows = { ...old };
        for (const [date, counts] of Object.entries(pending)) {
            const row = rows[date] ??= empty();
            for (const field of Object.keys(counts) as (keyof Counts)[]) row[field] += counts[field];
        }
        return Object.fromEntries(Object.keys(rows).sort().slice(-30).map(date => [date, rows[date]]));
    }).catch(() => showToast({ text: "Could not save your activity counts.", variant: "critical" }));
}
function reset() {
    voice(false);
    void flush();
    owner = "";
}
function connect() {
    reset();
    owner = UserStore.getCurrentUser()?.id ?? "";
    if (owner) voice(!!VoiceStateStore.getVoiceStateForUser(owner)?.channelId);
}
function Panel() {
    const [rows, setRows] = useState<History>({});
    const [revision, refresh] = useState(0);
    useEffect(() => {
        let closed = false;
        const id = UserStore.getCurrentUser()?.id;
        if (!id) return;
        voice(!!started);
        flush().then(() => DataStore.get<History>(key(id))).then(data => {
            if (!closed && UserStore.getCurrentUser()?.id === id) setRows(data ?? {});
        }).catch(() => { if (!closed) showToast({ text: "Could not load activity counts." }); });
        return () => { closed = true; };
    }, [revision]);
    return <div>
        <Button onClick={() => refresh(n => n + 1)}>Refresh activity</Button>
        {!Object.keys(rows).length && <p>No recorded activity yet.</p>}
        {Object.keys(rows).sort().reverse().map(date => <div key={date} style={{ marginTop: 12 }}>
            <strong>{date}</strong>
            <p>{rows[date].messages} messages · {rows[date].given} reactions given · {rows[date].received} received · {Math.floor(rows[date].voice / 60000)} min in voice</p>
        </div>)}
    </div>;
}
export default definePlugin({
    name: "PersonalAnalytics",
    description: "View local message, reaction and voice totals for the last 30 active days in plugin settings.",
    authors: [{ name: "LOSTSTR", id: 0n }],
    settingsAboutComponent: Panel,
    start() {
        connect();
        timer = setInterval(() => { voice(!!started); void flush(); }, 60000);
    },
    stop() { clearInterval(timer); reset(); },
    flux: {
        CONNECTION_OPEN: connect,
        LOGOUT: reset,
        MESSAGE_CREATE({ message }) {
            if (owner && message.author?.id === owner && !message.state) current().messages++;
        },
        MESSAGE_REACTION_ADD({ userId, channelId, messageId }) {
            if (!owner) return;
            if (userId === owner) current().given++;
            else if (MessageStore.getMessage(channelId, messageId)?.author?.id === owner) current().received++;
        },
        VOICE_STATE_UPDATES({ voiceStates }) {
            const entry = voiceStates.find(s => s.userId === owner);
            if (entry) voice(!!entry.channelId);
        }
    }
});
