// HexCord adaptation of Equicord · src/equicordplugins/toastNotifications/index.tsx
/*
 * Vencord, a Discord client mod
 * Copyright (c) 2026 Vendicated and contributors
 * SPDX-License-Identifier: GPL-3.0-or-later
 */
import definePlugin, { OptionType } from "@utils/types";
import { definePluginSettings } from "@api/Settings";
import { inspect } from "../../prismdock/alerts09";
import { ChannelStore, NavigationRouter, RelationshipStore, StreamerModeStore, UserStore } from "@webpack/common";
const settings = definePluginSettings({
    dms: { type: OptionType.BOOLEAN, default: true, description: "Direct messages" },
    groups: { type: OptionType.BOOLEAN, default: true, description: "Group DMs" },
    friends: { type: OptionType.BOOLEAN, default: false, description: "Friends in servers" },
    pings: { type: OptionType.BOOLEAN, default: true, description: "Direct mentions" },
    channels: { type: OptionType.STRING, default: "", description: "Additional channel IDs, comma separated" },
    ignore: { type: OptionType.STRING, default: "", description: "Ignored author IDs, comma separated" },
    preview: { type: OptionType.BOOLEAN, default: false, description: "Include a short message preview" },
    timeout: { type: OptionType.NUMBER, default: 6, min: 2, max: 30, description: "Seconds before dismissal" },
    count: { type: OptionType.NUMBER, default: 3, min: 1, max: 8, description: "Maximum simultaneous alerts" },
    bottom: { type: OptionType.BOOLEAN, default: false, description: "Place at bottom right" }
});
const alerts = new Map<string, () => void>();
let root: HTMLElement | undefined;
function clear() {
    alerts.forEach(remove => remove());
    root?.remove();
    root = undefined;
}
function privacy() { if (StreamerModeStore.enabled) clear(); }
function includes(list: string, id: string) { return list.split(",").some(s => s.trim() === id); }

export default definePlugin({
    name: "ToastNotifications",
    description: "Display a stack of clickable alerts for selected channels, mentions, friends and direct messages.",
    authors: [{ name: "Skully, Ethan and Buzzy", id: 0n }, { name: "HexCord", id: 0n }],
    tags: ["Utility"],
    settings,
    start() { StreamerModeStore.addChangeListener(privacy); },
    stop() { clear(); StreamerModeStore.removeChangeListener(privacy); },
    flux: {
        LOGOUT: clear,
        MESSAGE_CREATE({ message }) {
            const hit = inspect(message);
            if (!hit || StreamerModeStore.enabled || alerts.has(message.id) || message.flags & 4096) return;
            const s = settings.store;
            const id = message.author.id;
            const type = ChannelStore.getChannel(message.channel_id)?.type;
            if (includes(s.ignore,id) || !(type === 1 && s.dms || type === 3 && s.groups ||
                hit.direct && s.pings || !hit.dm && s.friends && RelationshipStore.isFriend(id) || includes(s.channels,message.channel_id))) return;
            if (!root) {
                root = document.createElement("aside");
                root.setAttribute("aria-live","polite");
                document.body.append(root);
            }
            root.style.cssText = "position:fixed;right:18px;z-index:10000;display:grid;gap:6px;max-width:min(330px,90vw);" + (s.bottom ? "bottom" : "top") + ":38px";
            const node = document.createElement("button");
            node.style.cssText = "background:var(--background-surface-higher,#212226);color:var(--text-normal,#eee);border:1px solid var(--border-subtle,#555);border-radius:8px;padding:12px;text-align:left;overflow-wrap:anywhere;cursor:pointer";
            node.textContent = message.author.username + " · " + hit.location +
                (s.preview && message.content && !message.content.includes("||") ? " — " + message.content.slice(0,120) : "");
            const remove = () => { clearTimeout(timer); node.remove(); alerts.delete(message.id); };
            const timer = setTimeout(remove, 1000 * Math.max(2, Math.min(30, s.timeout)));
            node.onclick = () => { remove(); if (UserStore.getCurrentUser()?.id === hit.me) NavigationRouter.transitionTo(hit.path); };
            node.onkeydown = e => { if (e.key === "Escape") remove(); };
            alerts.set(message.id, remove);
            root.append(node);
            while (alerts.size > Math.max(1, Math.min(8, s.count))) alerts.values().next().value?.();
        }
    }
});
