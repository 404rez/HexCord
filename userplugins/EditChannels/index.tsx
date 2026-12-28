/*
 * TestCord adaptation for HexCord
 * Copyright (c) 2026 Vendicated and contributors
 * SPDX-License-Identifier: GPL-3.0-or-later
 */
import { definePluginSettings } from "@api/Settings";
import { Button } from "@components/Button";
import { closeModal, ChannelStore, Menu, Modal, openModal, TextInput, useState } from "@webpack/common";
import definePlugin, { OptionType } from "@utils/types";

interface Override { name: string; color: string; }
const settings = definePluginSettings({
    aliases: { type: OptionType.CUSTOM, default: {} as Record<string, Override> }
});
const modalKey = "hc-local-channel";
let cache = new WeakMap<object, object>();
let restore: (() => void) | undefined;

export function project<T extends { id: string; }>(source: T): T {
    if (!source) return source;
    const alias = settings.store.aliases[source.id];
    if (!alias) return source;
    const cached = cache.get(source);
    if (cached) return cached as T;
    const descriptors: PropertyDescriptorMap = Object.getOwnPropertyDescriptors(source);
    const set = (key: string, value: unknown) => descriptors[key] = { value, enumerable: true, configurable: true };
    if (alias.name) set("name", alias.name);

    const next = Object.create(Object.getPrototypeOf(source), descriptors);
    cache.set(source, next);
    return next;
}

export function save(id: string, name: string, color = "") {
    if (!/^\d{15,20}$/.test(id)) return;
    const aliases = { ...settings.store.aliases };
    if (name.trim() || color) aliases[id] = { name: name.trim(), color };
    else delete aliases[id];
    settings.store.aliases = aliases;
    cache = new WeakMap();
    ChannelStore.emitChange();
}
function Editor({ target }: { target: string; }) {
    const [id, pick] = useState(target);
    const [name, rename] = useState(settings.store.aliases[id]?.name ?? "");
    const [color, paint] = useState(settings.store.aliases[id]?.color ?? "");
    const valid = /^\d{15,20}$/.test(id) && (!color || /^#[0-9a-f]{6}$/i.test(color));
    return <div style={{ display: "grid", gap: 8 }}>
        <TextInput label="Discord channel ID" disabled={!!target} value={id} onChange={value => {
            pick(value);
            rename(settings.store.aliases[value]?.name ?? "");
            paint(settings.store.aliases[value]?.color ?? "");
        }} />
        <TextInput label="Local display name" value={name} onChange={rename} maxLength={80} />

        <Button disabled={!valid} onClick={() => { save(id, name, color); closeModal(modalKey); }}>Save locally</Button>
        <Button variant="secondary" disabled={!settings.store.aliases[id]} onClick={() => { save(id, ""); closeModal(modalKey); }}>Reset</Button>
    </div>;
}
function open(target: string) {
    openModal(props => <Modal {...props} title="Edit channel locally"><Editor target={target} /></Modal>, { modalKey });
}
function menu(children: any[], props: any) {
    const id = props.thread?.id ?? props.channel?.id;
    if (id) children.push(<Menu.MenuItem id="hc-local-channel" label="Edit channel locally" action={() => open(id)} />);
}

export default definePlugin({
    name: "EditChannels",
    description: "Give channels and group DMs local display names from their context menus.",
    authors: [{ name: "DevilBro", id: 0n }],
    tags: ["Utility", "Servers"],
    settings,
    settingsAboutComponent: () => <Button onClick={() => open("")}>Edit by channel ID</Button>,
    contextMenus: { "channel-context": menu, "thread-context": menu, "gdm-context": menu },
    start() {
        if (restore) return;
        const original = ChannelStore.getChannel;
        const wrapped: typeof original = function (...args) {
            if (!restore) return original.apply(ChannelStore, args);
            return project(original.apply(ChannelStore, args));
        };
        ChannelStore.getChannel = wrapped;
        restore = () => {
            if (ChannelStore.getChannel === wrapped) ChannelStore.getChannel = original;
        };
        ChannelStore.emitChange();
    },
    stop() {
        restore?.();
        restore = undefined;
        cache = new WeakMap();
        closeModal(modalKey);
        ChannelStore.emitChange();
    }
});
