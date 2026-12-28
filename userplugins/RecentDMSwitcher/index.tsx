/*
 * Equicord adaptation for HexCord
 * Copyright (c) 2025 Vendicated and contributors
 * SPDX-License-Identifier: GPL-3.0-or-later
 */
import { definePluginSettings } from "@api/Settings";
import { ChannelRouter, ChannelStore, SelectedChannelStore, UserStore } from "@webpack/common";
import definePlugin, { OptionType } from "@utils/types";

const settings = definePluginSettings({
    limit: { type: OptionType.NUMBER, min: 2, max: 30, default: 10, description: "Recent DMs in the switcher" },
    groups: { type: OptionType.BOOLEAN, default: true, description: "Include group chats" }
});
let owner: string | undefined;
let history: string[] = [];
let cycle: string[] = [];
let index = 0;
let overlay: HTMLElement | undefined;
function valid(id: string) {
    const ch = ChannelStore.getChannel(id);
    return ch && (ch.type === 1 || settings.store.groups && ch.type === 3);
}
function cancel() {
    overlay?.remove();
    overlay = undefined;
    cycle = [];
}
export function visit(id: string) {
    const account = UserStore.getCurrentUser()?.id;
    if (owner !== account) { cancel(); owner = account; history = []; }
    if (!account || !id || !valid(id)) return;
    history = [id, ...history.filter(x => x !== id)].slice(0, settings.store.limit);
}
function down(e: KeyboardEvent) {
    if (e.key === "Escape") return cancel();
    if (e.key !== "Tab" || !(e.ctrlKey || e.metaKey) || e.altKey || e.defaultPrevented || document.querySelector('[role="dialog"]')) return;
    if (!cycle.length) {
        const current = SelectedChannelStore.getChannelId();
        visit(current);
        cycle = history.filter(valid);
        index = cycle.indexOf(current);
        if (!cycle.length || cycle.length === 1 && index === 0) return cancel();
        if (index === -1 && e.shiftKey) index = 0;
    }
    e.preventDefault();
    e.stopPropagation();
    index = (index + (e.shiftKey ? -1 : 1) + cycle.length) % cycle.length;
    overlay ??= document.createElement("div");
    overlay.style.cssText = "position:fixed;top:15vh;left:50%;transform:translateX(-50%);z-index:5000;background:#171819;color:#fcfcfc;border:1px solid #616263;border-radius:10px;padding:14px;max-width:min(90vw,430px);overflow-wrap:anywhere";
    overlay.setAttribute("role", "status");
    const channel = ChannelStore.getChannel(cycle[index]);
    overlay.textContent = (index + 1) + " / " + cycle.length + " · " + (channel?.name || channel?.recipients.map(id => UserStore.getUser(id)?.username ?? id).join(", ") || "DM");
    document.body.append(overlay);
}
function up(e: KeyboardEvent) {
    if (!cycle.length || e.ctrlKey || e.metaKey) return;
    const target = cycle[index];
    cancel();
    if (owner === UserStore.getCurrentUser()?.id && valid(target)) ChannelRouter.transitionToChannel(target);
}

export default definePlugin({
    name: "RecentDMSwitcher",
    description: "Hold Ctrl and press Tab or Shift+Tab to cycle recent DMs. Release Ctrl to jump.",
    authors: [{ name: "mmeta", id: 0n }],
    tags: ["Utility", "Servers"],
    settings,
    flux: { CHANNEL_SELECT({ channelId }) { visit(channelId); }, CONNECTION_OPEN() { cancel(); visit(SelectedChannelStore.getChannelId()); } },
    start() {
        visit(SelectedChannelStore.getChannelId());
        document.addEventListener("keydown", down, true);
        document.addEventListener("keyup", up, true);
        window.addEventListener("blur", cancel);
    },
    stop() {
        document.removeEventListener("keydown", down, true);
        document.removeEventListener("keyup", up, true);
        window.removeEventListener("blur", cancel);
        cancel();
        history = [];
        owner = undefined;
    }
});
