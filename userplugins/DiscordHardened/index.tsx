// HexCord adaptation of Illegalcord · src/illegalcordplugins/DiscordHardened/index.ts
/*
 * Vencord, a Discord client mod
 * Copyright (c) 2026 Vendicated and contributors
 * SPDX-License-Identifier: GPL-3.0-or-later
 */
import definePlugin, { OptionType } from "@utils/types";
import { definePluginSettings } from "@api/Settings";
import { Button } from "@components/Button";
import { useState } from "@webpack/common";
const settings = definePluginSettings({
    warn: { type: OptionType.BOOLEAN, default:true, description:"Warn about executable or misleading filenames" },
    embeds: { type: OptionType.BOOLEAN, default:true, description:"Collapse external previews except trusted domains (reload after changes)" },
    trusted: { type: OptionType.STRING, default:"discord.com,discord.gg", description:"Trusted hostnames separated by commas (reload after changes)" }
});
export function risky(name: string) {
    return /[\u202a-\u202e\u2066-\u2069]|\.(exe|msi|ps1|jar|scr|reg|bat|cmd|js|vbs|lnk|hta|com|pif|iso|dll|cpl|wsf|appx)[. ]*$/i.test(name);
}
function Notice({ list }: { list:string[] }) {
    const [visible, set] = useState(false);
    return <div role="note" style={{ color:"var(--text-danger)" }}>Potentially unsafe attachment · {list.length}
        <Button size="small" onClick={()=>set(!visible)}>Review names</Button>
        {visible && list.map((name,i)=><p key={i}><bdi>{JSON.stringify(name)}</bdi></p>)}</div>;
}

export default definePlugin({
    name: "DiscordHardened",
    description: "Flag risky attachments and collapse previews from untrusted sites until requested.",
    authors: [{ name: "irritably", id: 0n }, { name: "HexCord", id: 0n }],
    tags: ["Privacy"],
    settings, dependencies:["MessageAccessoriesAPI"],
    renderMessageAccessory({ message }) {
        const list = settings.store.warn && message?.attachments?.filter((a:{filename:string})=>risky(a.filename)).map((a:{filename:string})=>a.filename);
        return list?.length ? <Notice list={list}/> : null;
    },
    start() {
        this.style = document.createElement("style");
        document.head.append(this.style);
        this.apply();
    },
    style: undefined as HTMLStyleElement | undefined,
    apply() {
        if (!this.style) return;
        const hosts = settings.store.trusted.split(",").map(s=>s.trim().toLowerCase()).filter(s=>/^[a-z0-9.-]+$/.test(s));
        const exceptions = hosts.map(h => ':not(:has(a[href^="https://' + h + '/" i]))').join("");
        this.style.textContent = settings.store.embeds ? 'article[class*="embedFull_"]:has(a[href^="http"])' + exceptions + ':not(:hover,:focus-within){max-height:42px!important;overflow:hidden!important;opacity:.65}' : "";
    },
    stop() { this.style?.remove(); this.style = undefined; }
});
