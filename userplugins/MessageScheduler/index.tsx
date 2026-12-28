// SPDX-License-Identifier: GPL-3.0-or-later
// Based on OpenCord / MessageScheduler by x2b. Copyright 2024–2026 Vendicated and contributors.
import { definePluginSettings } from "@api/Settings";
import definePlugin, { OptionType } from "@utils/types";
import { ApplicationCommandInputType, ApplicationCommandOptionType, findOption, RequiredMessageOption, sendBotMessage } from "@api/Commands";
import { insertTextIntoChatInputBox } from "@utils/discord";
import { Menu, SelectedChannelStore, showToast, UserStore } from "@webpack/common";

const settings = definePluginSettings({
    notify: { type: OptionType.BOOLEAN, description: "Show a local toast when a scheduled draft is ready.", default: true }
});
interface Entry {
    channel: string;
    owner: string;
    text: string;
    due: number;
    timer: ReturnType<typeof setTimeout>;
}
const drafts = new Set<Entry>();
function clear() {
    drafts.forEach(entry => clearTimeout(entry.timer));
    drafts.clear();
}
// ScheduledMessages (Equicord, mmeta and prism) also accepts an explicit date.
export function delay(input: string) {
    const value = input.trim().toLowerCase();
    const absolute = /^(\d{4})-(\d\d)-(\d\d)[ t](\d\d):(\d\d)$/.exec(value);
    if (absolute) {
        const [year, month, day, hour, minute] = absolute.slice(1).map(Number);
        const date = new Date(year, month - 1, day, hour, minute);
        if (date.getFullYear() !== year || date.getMonth() + 1 !== month || date.getDate() !== day ||
            date.getHours() !== hour || date.getMinutes() !== minute) return 0;
        return Math.max(0, date.getTime() - Date.now());
    }
    const clock = /^([01]?\d|2[0-3]):([0-5]\d)$/.exec(value);
    if (clock) {
        const now = new Date();
        const date = new Date(now.getTime());
        date.setHours(Number(clock[1]), Number(clock[2]), 0, 0);
        if (date <= now) date.setDate(date.getDate() + 1);
        return date.getTime() - now.getTime();
    }
    if (!/^(?:\d{1,5}[dhms]){1,4}$/.test(value)) return 0;
    const units: Record<string, number> = { d: 86400, h: 3600, m: 60, s: 1 };
    let seconds = 0;
    for (const [, amount, unit] of value.matchAll(/(\d+)([dhms])/g)) seconds += Number(amount) * units[unit];
    return seconds * 1000;
}

export default definePlugin({
    name: "MessageScheduler",
    description: "Schedule a channel draft with /scheduledraft and review it from the composer menu. Never posts automatically.",
    authors: [{ name: "x2b", id: 0n }],
    tags: ["Commands", "Chat"],
    settings,
    dependencies: ["CommandsAPI"],
    stop: clear,
    flux: {
        LOGOUT: clear,
        CHANNEL_DELETE({ channel }) {
            for (const item of drafts) if (item.channel === channel?.id) {
                clearTimeout(item.timer);
                drafts.delete(item);
            }
        }
    },
    commands: [{
        name: "scheduledraft",
        description: "Keep a timed draft for this session. Insert it from the channel composer menu when ready.",
        inputType: ApplicationCommandInputType.BUILT_IN,
        options: [RequiredMessageOption, {
            name: "when", description: "Delay like 1h30m, local HH:MM or YYYY-MM-DD HH:MM",
            type: ApplicationCommandOptionType.STRING, required: true
        }],
        execute(args, { channel }) {
            const owner = UserStore.getCurrentUser()?.id;
            const text = findOption(args, "message", "").trim();
            const ms = delay(findOption(args, "when", ""));
            const reply = (content: string) => { sendBotMessage(channel.id, { content }); };
            if (!owner || !text || text.length > 2000 || ms < 1000 || ms > 604800000)
                return reply("Use 1–2000 characters and a delay between one second and seven days, or local HH:MM / YYYY-MM-DD HH:MM.");
            if (drafts.size >= 20) return reply("Remove a pending draft first. Up to 20 can be kept per session.");
            const due = Date.now() + ms;
            const item: Entry = {
                owner, channel: channel.id, text, due,
                timer: setTimeout(() => {
                    if (drafts.has(item) && UserStore.getCurrentUser()?.id === owner && settings.store.notify)
                        showToast({ text: "Scheduled draft ready. Review it in the original conversation’s composer menu." });
                }, ms)
            };
            drafts.add(item);
            reply("Draft scheduled for " + new Date(due).toLocaleString() + ". Disabling the plugin or exiting clears pending drafts.");
        }
    }],
    contextMenus: {
        "textarea-context"(children) {
            const id = SelectedChannelStore.getChannelId();
            const owner = UserStore.getCurrentUser()?.id;
            const items = [...drafts].filter(item => item.channel === id && item.owner === owner).sort((a, b) => a.due - b.due);
            if (!items.length) return;
            children.push(<Menu.MenuItem id="hc-scheduled" label={"Scheduled drafts (" + items.length + ")"}>
                {items.map((item, index) => <Menu.MenuItem key={index} id={"hc-timed-" + index}
                    label={(item.due <= Date.now() ? "Ready · " : "") + item.text.slice(0, 40)}
                    subtext={new Date(item.due).toLocaleString()}>
                    <Menu.MenuItem id={"hc-draft-insert-" + index} label="Insert and remove" disabled={item.due > Date.now()}
                        action={() => {
                            if (!drafts.has(item) || item.due > Date.now() || owner !== UserStore.getCurrentUser()?.id || id !== SelectedChannelStore.getChannelId()) return;
                            insertTextIntoChatInputBox(item.text);
                            clearTimeout(item.timer);
                            drafts.delete(item);
                        }} />
                    <Menu.MenuItem id={"hc-draft-cancel-" + index} label="Cancel draft"
                        action={() => { clearTimeout(item.timer); drafts.delete(item); }} />
                </Menu.MenuItem>)}
            </Menu.MenuItem>);
        }
    }
});
