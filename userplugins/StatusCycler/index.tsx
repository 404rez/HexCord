// HexCord adaptation of OpenCord · src/illegalcordplugins/statusCycler/index.tsx
/*
 * Vencord, a Discord client mod
 * Copyright (c) 2026 Vendicated and contributors
 * SPDX-License-Identifier: GPL-3.0-or-later
 */
import definePlugin, { OptionType } from "@utils/types";
import { definePluginSettings } from "@api/Settings";
import { getUserSetting } from "@api/UserSettings";
import { UserStore, showToast } from "@webpack/common";
const settings = definePluginSettings({
    phrases: { type: OptionType.STRING, default: "", description: "Public statuses separated by |" },
    minutes: { type: OptionType.NUMBER, default: 30, description: "Minutes per phrase (minimum 5)", min:5, max:1440 },
    parseEmoji: { type: OptionType.BOOLEAN, default:false, description: "Use a leading Unicode emoji as the status icon" },
    random: { type: OptionType.BOOLEAN, default:false, description: "Randomize the next phrase" }
});
// Optional per-phrase icons from AnimatedStatus by shxdes69.
export function phrase(value:string){
    const symbol = new Intl.Segmenter(undefined,{granularity:"grapheme"}).segment(value)[Symbol.iterator]().next().value?.segment;
    if(!symbol || !/^\p{Extended_Pictographic}/u.test(symbol) || !value.slice(symbol.length).trim())return {text:value,emojiName:""};
    return {text:value.slice(symbol.length).trim(),emojiName:symbol};
}
let timer: ReturnType<typeof setTimeout> | undefined;
let serial = 0, index = 0;
const status = () => getUserSetting("status", "customStatus");
let previous: ReturnType<NonNullable<ReturnType<typeof status>>["getSetting"]> | undefined;
let owner = "", last = "";
let queue = Promise.resolve();
async function tick(id: number) {
    const field = status();
    if (!field || id !== serial || !owner || owner !== UserStore.getCurrentUser()?.id) return;
    const current = field.getSetting();
    if (last && last !== current?.text) { last = ""; return; }
    const choices = settings.store.phrases.split("|").map(t=>t.trim().slice(0,128)).filter(Boolean);
    if (choices.length) {
        if (!last) previous = current;
        const value = choices[(settings.store.random ? Math.floor(Math.random()*choices.length) : index++) % choices.length];
        const { text, emojiName } = settings.store.parseEmoji ? phrase(value) : {text:value,emojiName:""};
        await field.updateSetting({ text, emojiId:"0", emojiName, createdAtMs:String(Date.now()), expiresAtMs:"0" });
        last = text;
    }
    if (serial === id) timer = setTimeout(() => schedule(id), choices.length ? Math.max(5,settings.store.minutes || 30)*60000 : 15000);
}
function report() { showToast({ text: "StatusCycler stopped. Check your custom status.", variant:"critical" }); }
function schedule(id: number) { queue = queue.then(()=>tick(id)).catch(report); }
function stop() {
    serial++;
    clearTimeout(timer);
    queue = queue.then(async () => {
        const field = status();
        if (field && last && owner === UserStore.getCurrentUser()?.id && field.getSetting()?.text === last)
            await field.updateSetting(previous);
    }).catch(report).finally(()=>{ last = owner = ""; previous = undefined; });
}

export default definePlugin({
    name: "StatusCycler",
    description: "Rotate custom status phrases on a timer and restore your previous status when stopped.",
    authors: [{ name: "irritably", id: 0n }, { name: "HexCord", id: 0n }],
    tags: ["Utility"],
    settings, dependencies: ["UserSettingsAPI"],
    start() {
        const id = ++serial;
        queue = queue.then(() => { owner = UserStore.getCurrentUser()?.id ?? ""; index = 0; });
        schedule(id);
    },
    flux: { LOGOUT: stop },
    stop
});
