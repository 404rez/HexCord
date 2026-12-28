/*
 * Vencord, a Discord client mod
 * Copyright (c) 2026 Vendicated and contributors
 * SPDX-License-Identifier: GPL-3.0-or-later
 */
// HexCord adaptation of TestCord EnrichedHeader.
import definePlugin, { OptionType } from "@utils/types";
import { ChannelStore, GuildStore, SelectedChannelStore } from "@webpack/common";
import { definePluginSettings } from "@api/Settings";
const settings = definePluginSettings({
    server: { type: OptionType.BOOLEAN, description: "Show server name", default: true, onChange: mount },
    shortcuts: { type: OptionType.BOOLEAN, description: "Add pins, threads and member list controls", default: true, onChange: mount }
});
let label: HTMLElement | undefined;
let timer: ReturnType<typeof setInterval> | undefined;
function mount() {
    if (!timer) return;
    const target = document.querySelector('[data-fullscreen] > [class*="bar_"] > [class*="trailing_"]');
    const channel = ChannelStore.getChannel(SelectedChannelStore.getChannelId());
    if (!target || !channel?.guild_id) { label?.remove(); return; }
    const name = (settings.store.server ? (GuildStore.getGuild(channel.guild_id)?.name ?? "") + " / " : "") + "#" + channel.name;
    const shortcuts = settings.store.shortcuts ? ["Pinned Messages", "Threads", "Show Member List", "Hide Member List"].filter(find) : [];
    const key = [name, ...shortcuts].join("|");
    if (label?.parentElement === target && label.dataset.key === key) return;
    label?.remove();
    label = document.createElement("span");
    label.dataset.key = key;
    label.style.cssText = "display:flex;align-items:center;gap:8px;max-width:38vw;overflow:hidden;font-size:12px;color:var(--text-muted);-webkit-app-region:no-drag";
    const text = document.createElement("span");
    text.style.cssText = "overflow:hidden;text-overflow:ellipsis;white-space:nowrap";
    text.textContent = text.title = name;
    label.append(text);
    for (const title of shortcuts) {
        const button = document.createElement("button");
        button.title = title;
        button.textContent = title.replace("Pinned Messages", "Pins").replace(/^(Show|Hide) Member List$/, "Members");
        button.style.color = "var(--text-link)";
        button.onclick = () => find(title)?.click();
        label.append(button);
    }
    target.prepend(label);
}
function find(name: string) { return document.querySelector<HTMLElement>('[class*="toolbar_"] [aria-label="' + name + '" i]'); }

export default definePlugin({
    name: "EnrichedHeader",
    description: "Show server and channel breadcrumbs plus shortcuts to existing channel controls in the title bar.",
    authors: [{ name: "kamaras", id: 0n }, { name: "HexCord", id: 0n }],
    tags: ["Appearance"],
    settings,
    start() { timer ??= setInterval(mount, 1500); SelectedChannelStore.addChangeListener(mount); mount(); },
    stop() {
        clearInterval(timer);
        timer = undefined;
        SelectedChannelStore.removeChangeListener(mount);
        label?.remove();
        label = undefined;
    }
});
