/*
 * Vencord, a Discord client mod
 * Copyright (c) 2026 Vendicated and contributors
 * SPDX-License-Identifier: GPL-3.0-or-later
 */
// HexCord adaptation of TestCord · src/testcordplugins/ghostPingAlert/index.ts
import definePlugin, { OptionType } from "@utils/types";
import { definePluginSettings } from "@api/Settings";
import { PresenceStore, showToast, UserStore } from "@webpack/common";
import { inspect } from "../../prismdock/alerts09";

const settings = definePluginSettings({
    everyone: { type: OptionType.BOOLEAN, default: false, description: "Include @everyone and @here" }
});
const pings = new Map<string, { owner: string; name: string; }>();
function clear() { pings.clear(); }
function removed(id: string) {
    const ping = pings.get(id);
    pings.delete(id);
    if (ping && ping.owner === UserStore.getCurrentUser()?.id && PresenceStore.getStatus(ping.owner) !== "dnd")
        showToast({ text: ping.name + " deleted a mention." });
}

export default definePlugin({
    name: "GhostPingAlert",
    description: "Show a toast when a message mentioning you is deleted. Message text is never saved.",
    authors: [{ name: "Sharp", id: 0n }, { name: "HexCord", id: 0n }],
    tags: ["Notifications"],
    settings,
    flux: {
        MESSAGE_CREATE({ message }) {
            const hit = inspect(message, true);
            if (!hit || !(hit.direct || (settings.store.everyone && message.mention_everyone))) return;
            pings.set(message.id, { owner: hit.me, name: message.author.username });
            if (pings.size > 500) pings.delete(pings.keys().next().value!);
        },
        MESSAGE_DELETE({ id }) { removed(id); },
        MESSAGE_DELETE_BULK({ ids }) { for (const id of ids ?? []) removed(id); },
        LOGOUT: clear
    },
    stop: clear
});
