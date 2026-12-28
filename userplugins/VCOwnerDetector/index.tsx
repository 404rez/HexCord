/*
 * Vencord, a Discord client mod
 * Copyright (c) 2026 Vendicated and contributors
 * SPDX-License-Identifier: GPL-3.0-or-later
 */
// HexCord adaptation of TestCord VCOwnerDetector.
import definePlugin, { OptionType } from "@utils/types";
import { Menu, PermissionStore, PermissionsBits, UserStore, showToast } from "@webpack/common";
import { definePluginSettings } from "@api/Settings";
const settings = definePluginSettings({
    mask: { type: OptionType.STRING, default: "16", description: "Decimal permission mask. 16 matches Manage Channels.",
        isValid: (s: string) => /^[1-9]\d{0,19}$/.test(s) || "Enter a positive decimal mask" },
    exact: { type: OptionType.BOOLEAN, description: "Require an exact mask match", default: false }
});

export default definePlugin({
    name: "VCOwnerDetector",
    description: "Inspect explicit member permission grants on visible voice channels to identify possible room managers.",
    authors: [{ name: "dot", id: 0n }, { name: "HexCord", id: 0n }],
    tags: ["Voice"],
    settings,
    contextMenus: { "channel-context"(children, { channel }) {
        if (channel?.type !== 2 || !PermissionStore.can(PermissionsBits.VIEW_CHANNEL, channel)) return;
        const { mask, exact } = settings.store;
        if (!/^[1-9]\d{0,19}$/.test(mask)) return;
        const required = BigInt(mask);
        const candidates = Object.values<{ type: number; id: string; allow: bigint; }>(channel.permissionOverwrites ?? {}).filter(row => row.type === 1 &&
            (exact ? BigInt(row.allow) === required : (BigInt(row.allow) & required) === required));
        children.push(<Menu.MenuItem id="hc-managers" label={"Possible voice managers · " + candidates.length}
            action={() => { if (!candidates.length) showToast({ text: "No explicit member grants matched." }); }}>
            {candidates.slice(0, 30).map(row => <Menu.MenuItem key={row.id} id={"hc-manager-" + row.id} disabled
                label={UserStore.getUser(row.id)?.username || row.id}/>)}
        </Menu.MenuItem>);
    } }
});
