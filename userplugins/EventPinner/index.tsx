// HexCord port of TestCord / src/testcordplugins/eventPinner/index.tsx
/*
 * Vencord, a Discord client mod
 * Copyright (c) 2026 Vendicated and contributors
 * SPDX-License-Identifier: GPL-3.0-or-later
 */
import definePlugin, { OptionType } from "@utils/types";
import { definePluginSettings } from "@api/Settings";
import { Button } from "@components/Button";
import { GuildScheduledEventStore, GuildStore, Menu, Modal, PermissionStore, PermissionsBits, RestAPI, StreamerModeStore, UserStore, closeModal, openModal, showToast, useRef, useState, useStateFromStores } from "@webpack/common";

const key = "hc-event-pinner";
let generation = 0;
export function snapshot(e: any) {
    if (!e?.id || e.status !== 1 || e.recurrence_rule || e.recurrenceRule || ![1,2,3].includes(e.entity_type)) return;
    return {
        id: String(e.id),
        body: { name: e.name as string, description: e.description ?? null, privacy_level: 2,
            entity_type: e.entity_type, channel_id: e.channel_id ?? null,
            entity_metadata: e.entity_type === 3 ? { location: e.entity_metadata?.location } : null,
            scheduled_start_time: e.scheduled_start_time as string, scheduled_end_time: e.scheduled_end_time ?? null }
    };
}
type Pin = NonNullable<ReturnType<typeof snapshot>>;
const settings = definePluginSettings({
    pins: { type: OptionType.CUSTOM, default: {} as Record<string, Pin[]> },
    alerts: { type: OptionType.BOOLEAN, default: true, description: "Notify me when a pinned event is edited or deleted" }
});
function manage(id: string) {
    const guild = GuildStore.getGuild(id);
    return guild && PermissionStore.can(PermissionsBits.MANAGE_EVENTS, guild);
}
export function delta(pin: Pin, other?: Pin) {
    if (!other) return ["Missing event"];
    return Object.keys(pin.body).filter(k => JSON.stringify(pin.body[k]) !== JSON.stringify(other.body[k]));
}
function notify(action: any) {
    const e = action.guildScheduledEvent ?? action.guild_scheduled_event ?? action.event;
    if (!e?.id || !settings.store.alerts || StreamerModeStore.enabled) return;
    const group = UserStore.getCurrentUser()?.id + ":" + (e.guild_id ?? e.guildId);
    if (settings.store.pins[group]?.some(p => p.id === e.id))
        showToast({ text: "A pinned event changed. Review it from the server menu." });
}
function Viewer({ guild, me, token }: { guild: string; me: string; token: number; }) {
    const group = me + ":" + guild;
    const { pins } = settings.use(["pins"]);
    const stored = pins[group] ?? [];
    const live = useStateFromStores([GuildScheduledEventStore], () => GuildScheduledEventStore.getGuildScheduledEventsForGuild(guild));
    const [selected, choose] = useState("");
    const [feedback, report] = useState("");
    const [busy, lock] = useState(false);
    const running = useRef(false);
    const valid = () => generation === token && me === UserStore.getCurrentUser()?.id && manage(guild);
    function save(id: string, value?: Pin) {
        if (!valid()) return;
        const remaining = (settings.store.pins[group] ?? []).filter(p => p.id !== id);
        settings.store.pins = { ...settings.store.pins, [group]: value ? [value, ...remaining] : remaining };
        choose("");
    }
    async function restore(pin: Pin, previous?: Pin) {
        if (!valid() || running.current || !/^\d{15,20}$/.test(pin.id)) return;
        if (!(Date.parse(pin.body.scheduled_start_time) > Date.now() + 60000)) return report("Only future events can be restored.");
        const signature = JSON.stringify([pin, previous]);
        if (selected !== signature) return choose(signature);
        const path = "/guilds/" + guild + "/scheduled-events";
        const url = path + "/" + pin.id;
        running.current = true; lock(true); report("");
        try {
            let exists = true;
            try {
                const { body } = await RestAPI.get({ url });
                if (!previous || JSON.stringify(snapshot(body)) !== JSON.stringify(previous))
                    return report("Live event differs. Reopen to review.");
            } catch (error: any) {
                if (previous || error?.body?.code !== 10070) throw error;
                exists = false;
            }
            if (!valid() || !settings.store.pins[group]?.some(p => p.id === pin.id)) return;
            if (exists) {
                await RestAPI.patch({ url, body: pin.body });
                report("Restored event details.");
            } else {
                const listing = await RestAPI.get({ url: path });
                if (!Array.isArray(listing.body) || listing.body.some(e => e.id === pin.id || e.name === pin.body.name))
                    return report("A matching event may already exist.");
                if (!valid() || !settings.store.pins[group]?.some(p => p.id === pin.id)) return;
                const { body } = await RestAPI.post({ url: path, body: pin.body });
                if (!body?.id) throw Error();
                save(pin.id, { ...pin, id: body.id });
                report("Recreated event. Previous attendees and cover images were not transferred.");
            }
        } catch { report("Discord could not verify or restore this event. Check permissions and the schedule."); }
        finally { running.current = false; lock(false); choose(""); }
    }
    return <div>
        <p>Snapshots cover details, time and location for scheduled one-time events. Review each restore before confirming.</p>
        <h3>Pinned events</h3>
        {!stored.length && <p>No events pinned.</p>}
        {stored.map(p => {
            const found = live.find(e => p.id === e.id);
            const current = snapshot(found);
            const changes = delta(p,current);
            return <details key={p.id}><summary>{p.body.name} · {found && !current ? "Unavailable" : changes.join(", ") || "Unchanged"}</summary>
                <p>{p.body.description}</p><p>{new Date(p.body.scheduled_start_time).toLocaleString()} · {p.body.entity_metadata?.location ?? p.body.channel_id}</p>
                {changes.length > 0 && (!found || current) && <Button disabled={busy} onClick={() => restore(p,current)}>
                    {selected === JSON.stringify([p,current]) ? "Confirm change" : found ? "Restore saved details" : "Recreate event"}
                </Button>}
                {current && <Button variant="secondary" disabled={busy} onClick={() => save(p.id,current)}>Update snapshot</Button>}
                <Button variant="secondary" disabled={busy} onClick={() => save(p.id)}>Unpin</Button>
            </details>;
        })}
        <h3>Available events</h3>
        {live.map(e => {
            const p = snapshot(e);
            return p && !stored.some(row => row.id === p.id) ? <Button key={p.id} disabled={busy} onClick={() => save(p.id,p)}>Pin {p.body.name}</Button> : null;
        })}
        <p role="status">{feedback}</p>
    </div>;
}
function menu(items: any[], { guild }: any) {
    const me = UserStore.getCurrentUser()?.id;
    if (!me || !guild || !manage(guild.id)) return;
    items.push(<Menu.MenuItem id={key} label="Pinned events" action={() => {
        const token = ++generation;
        openModal(props => <Modal {...props} title="Pinned events"><Viewer guild={guild.id} me={me} token={token}/></Modal>,
            { modalKey: key, onCloseCallback: () => { if (token === generation) generation++; } });
    }}/>);
}
function close() { generation++; closeModal(key); }

export default definePlugin({
    name: "EventPinner",
    description: "Pin upcoming server events, review edits and restore details or recreate missing events after confirmation.",
    authors: [{ name: "dsghwww_41599", id: 0n }, { name: "HexCord", id: 0n }],
    tags: ["Servers"],
    settings, contextMenus: { "guild-context": menu, "guild-header-popout": menu },
    flux: { GUILD_SCHEDULED_EVENT_DELETE: notify, GUILD_SCHEDULED_EVENT_UPDATE: notify, LOGOUT: close },
    stop: close
});
