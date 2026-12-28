/*
 * Vencord, a Discord client mod
 * Copyright (c) 2026 Vendicated and contributors
 * SPDX-License-Identifier: GPL-3.0-or-later
 */
// HexCord adaptation of TestCord SilentCall.
import definePlugin, { OptionType } from "@utils/types";
import { ChannelStore, Menu } from "@webpack/common";
import { definePluginSettings } from "@api/Settings";
import { findByPropsLazy } from "@webpack";
const actions = findByPropsLazy("ring", "stopRinging") as { ring: (id: string, ...args: unknown[]) => unknown; };
const settings = definePluginSettings({
    groups: { type: OptionType.BOOLEAN, default: true, description: "Skip outgoing rings in group DMs" },
    direct: { type: OptionType.BOOLEAN, default: false, description: "Skip outgoing rings in one-to-one DMs" }
});
let restore: (() => void) | undefined;

export default definePlugin({
    name: "SilentCall",
    description: "Suppress outgoing call rings for selected DM types on clients exposing Discord’s ring action.",
    authors: [{ name: "sirphantom89 and k1ng_op", id: 0n }, { name: "HexCord", id: 0n }],
    tags: ["Voice"],
    settings,
    start() {
        if (restore) return;
        const original = actions.ring;
        if (typeof original !== "function") throw Error("Call ring action unavailable");
        let active = true;
        function ring(this: unknown, id: string, ...args: unknown[]) {
            const type = active && ChannelStore.getChannel(id)?.type;
            if ((type === 3 && settings.store.groups) || (type === 1 && settings.store.direct)) return;
            return original.call(this, id, ...args);
        }
        actions.ring = ring;
        restore = () => { active = false; if (actions.ring === ring) actions.ring = original; };
    },
    contextMenus: { "gdm-context"(children) {
        children.push(<Menu.MenuCheckboxItem id="hc-silent-group" label="Skip outgoing group rings" checked={settings.store.groups}
            action={() => { settings.store.groups = !settings.store.groups; }}/>);
    } },
    stop() { restore?.(); restore = undefined; }
});
