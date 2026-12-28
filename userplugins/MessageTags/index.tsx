/*
 * Kittycord adaptation for HexCord
 * Copyright (c) 2025 Vendicated and contributors
 * SPDX-License-Identifier: GPL-3.0-or-later
 */
import * as DataStore from "@api/DataStore";
import { definePluginSettings } from "@api/Settings";
import { Button } from "@components/Button";
import { ChannelStore, closeModal, Menu, MessageStore, Modal, NavigationRouter, openModal, showToast, TextInput, UserStore, useState, useStateFromStores, React } from "@webpack/common";
import definePlugin, { OptionType } from "@utils/types";

const settings = definePluginSettings({
    labels: { type: OptionType.STRING, default: "TODO, Important, Question, Funny", description: "Comma-separated labels for the message menu" }
});
type Tags = Record<string, { labels: string[]; channel: string; guild: string; }>;
let data: Tags = {};
let owner: string | undefined;
let generation = 0;
const modalKey = "hc-tagged";
const observers = new Set<() => void>();
function subscribe(fn: () => void) {
    observers.add(fn);
    return () => { observers.delete(fn); };
}
function publish(next: Tags) {
    data = next;
    observers.forEach(fn => fn());
}
function fail() {
    showToast({ text: "Unable to update message tags.", variant: "critical" });
}
function sync() {
    const user = UserStore.getCurrentUser()?.id;
    if (user === owner) return;
    owner = user;
    const token = ++generation;
    closeModal(modalKey);
    publish({});
    if (user) void DataStore.get<Tags>("hc-tags:" + user).then(entries => {
        if (generation === token) publish(entries ?? {});
    }).catch(fail);
}
export function revise(previous: Tags, id: string, channel: string, label: string) {
    const old = previous[id]?.labels ?? [];
    const labels = old.includes(label) ? old.filter(x => x !== label) : [...old, label];
    const next = { ...previous };
    if (label && labels.length) next[id] = { labels, channel, guild: ChannelStore.getChannel(channel)?.guild_id || "@me" };
    else delete next[id];
    return next;
}
async function toggle(id: string, channel: string, label: string) {
    const user = owner;
    if (!user || user !== UserStore.getCurrentUser()?.id) return;
    const token = ++generation;
    try {
        let next: Tags = {};
        await DataStore.update<Tags>("hc-tags:" + user, (old = {}) => next = revise(old, id, channel, label));
        if (owner === user && token === generation) publish(next);
    } catch { fail(); }
}
function Chips({ id }: { id: string; }) {
    const labels = React.useSyncExternalStore(subscribe, () => data[id]?.labels);
    return labels ? <span style={{ fontSize: 12, color: "var(--text-brand)" }}>{labels.map(t => "#" + t).join("  ")}</span> : null;
}
function List({ close }: { close: () => void; }) {
    const entries = React.useSyncExternalStore(subscribe, () => data);
    const [query, search] = useState("");
    const user = useStateFromStores([UserStore], () => UserStore.getCurrentUser()?.id);
    if (owner !== user) return null;
    return <>
        <TextInput autoFocus aria-label="Filter tagged messages" placeholder="Search tags or cached text" value={query} onChange={search} />
        {Object.entries(entries).map(([id, row]) => {
            const text = MessageStore.getMessage(row.channel, id)?.content || "Open message";
            if (!(row.labels.join(" ") + " " + text).toLowerCase().includes(query.toLowerCase())) return null;
            return <article key={id} style={{ color: "var(--text-normal)", marginTop: 12, overflowWrap: "anywhere" }}>
                <Chips id={id} /><p>{text.slice(0, 100)}</p>
                <div style={{ display: "flex", gap: 6 }}>
                    <Button size="small" onClick={() => { NavigationRouter.transitionTo("/channels/" + row.guild + "/" + row.channel + "/" + id); close(); }}>Jump</Button>
                    <Button size="small" variant="secondary" onClick={() => toggle(id, row.channel, "")}>Clear labels</Button>
                </div>
            </article>;
        })}
    </>;
}
function open() {
    openModal(props => <Modal {...props} title="Tagged messages"><List close={props.onClose} /></Modal>, { modalKey });
}

export default definePlugin({
    name: "MessageTags",
    description: "Right-click messages to add private labels. Search tagged items and jump to their messages.",
    authors: [{ name: "Kittycord", id: 0n }],
    tags: ["Utility", "Chat"],
    settings,
    dependencies: ["MessageAccessoriesAPI"],
    renderMessageAccessory: ({ message }) => message ? <Chips id={message.id} /> : null,
    contextMenus: {
        message(children, { message }) {
            if (!message?.id) return;
            const labels = new Set([...settings.store.labels.split(",").map(x => x.trim()).filter(Boolean).slice(0, 20), ...(data[message.id]?.labels ?? [])]);
            children.push(<Menu.MenuItem id="hc-tag" label="Message labels">
                {[...labels].map((label, i) => <Menu.MenuItem key={label} id={"hc-tag-" + i}
                    label={(data[message.id]?.labels.includes(label) ? "Remove " : "Add ") + label}
                    action={() => toggle(message.id, message.channel_id, label)} />)}
                <Menu.MenuItem id="hc-tags-list" label="Browse tagged messages" action={open} />
            </Menu.MenuItem>);
        }
    },
    toolboxActions: { "Browse tagged messages": open },
    start() { UserStore.addChangeListener(sync); sync(); },
    stop() {
        UserStore.removeChangeListener(sync);
        owner = undefined;
        generation++;
        publish({});
        closeModal(modalKey);
    }
});
