// HexCord adaptation of Kittycord · src/kittycordplugins/kittycordWrapped/index.tsx
/*
 * Kittycord, a Discord client mod
 * Copyright (c) 2025 Vendicated and contributors
 * SPDX-License-Identifier: GPL-3.0-or-later
 */
import definePlugin, { OptionType } from "@utils/types";
import { definePluginSettings } from "@api/Settings";
import { Button } from "@components/Button";
import { saveFile } from "@utils/web";
import { ChannelStore, GuildStore, UserStore, useState } from "@webpack/common";
interface Stats { messages: number; hours: number[]; servers: Record<string, number>; }
const settings = definePluginSettings({
    history: { type: OptionType.CUSTOM, default: {} as Record<string, Stats> }
});
function snapshot(year: number) {
    const id = UserStore.getCurrentUser()?.id;
    const stat = settings.store.history[id + ":" + year];
    if (!stat) return ["No activity recorded for " + year];
    const peak = stat.hours.indexOf(Math.max(...stat.hours));
    const top = Object.entries(stat.servers).sort((a,b) => b[1]-a[1]).slice(0, 3);
    return [stat.messages + " messages", "Peak hour · " + peak + ":00", ...top.map(([guild, n]) =>
        (GuildStore.getGuild(guild)?.name ?? "Previous server") + " · " + n)];
}
function download(year: number, rows: string[]) {
    const canvas = document.createElement("canvas");
    canvas.width = 860;
    canvas.height = 540;
    const c = canvas.getContext("2d")!;
    c.fillStyle = "#141517";
    c.fillRect(0, 0, canvas.width, canvas.height);
    c.font = "bold 44px sans-serif";
    c.fillStyle = "#ffedda";
    c.fillText("HexCord  /  " + year, 56, 82);
    c.font = "32px sans-serif";
    c.fillStyle = "#e1e2e5";
    rows.forEach((row,i) => c.fillText(row, 56, 166 + 68*i, 748));
    canvas.toBlob(blob => { if (blob) saveFile(new File([blob], "Wrapped-" + year + ".png", { type: "image/png" })); });
}
function Card() {
    const [year, set] = useState(new Date().getFullYear());
    const rows = snapshot(year);
    return <div>
        <Button onClick={() => set(year-1)}>Previous</Button> {year} <Button disabled={year >= new Date().getFullYear()} onClick={() => set(year+1)}>Next</Button>
        {rows.map((r,i) => <p key={i}>{r}</p>)}
        <Button disabled={rows.length < 2} onClick={() => download(year, rows)}>Save card including server names</Button>
    </div>;
}

export default definePlugin({
    name: "KittycordWrapped",
    description: "Build an annual activity card from your own local message counts and save a PNG.",
    authors: [{ name: "Kittycord", id: 0n }, { name: "HexCord", id: 0n }],
    tags: ["Utility"],
    settings,
    settingsAboutComponent: Card,
    flux: {
        MESSAGE_CREATE({ message }) {
            const id = UserStore.getCurrentUser()?.id;
            if (!id || message.author?.id !== id || message.state) return;
            const now = new Date();
            const key = id + ":" + now.getFullYear();
            const old = settings.store.history[key] ?? { messages: 0, hours: Array(24).fill(0), servers: {} };
            const hours = [...old.hours];
            hours[now.getHours()]++;
            const guild = ChannelStore.getChannel(message.channel_id)?.guild_id;
            const servers: Record<string, number> = { ...old.servers };
            if (guild) servers[guild] = (servers[guild] ?? 0) + 1;
            settings.store.history = { ...settings.store.history, [key]: { messages: old.messages+1, hours, servers } };
        }
    }
});
