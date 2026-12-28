// HexCord adaptation of Illegalcord · src/illegalcordplugins/IllegalcordAnnouncements/index.tsx
/*
 * Vencord, a Discord client mod
 * Copyright (c) 2026 Vendicated and contributors
 * SPDX-License-Identifier: GPL-3.0-or-later
 */
import definePlugin from "@utils/types";
import { Button } from "@components/Button";
import { isPluginEnabled } from "@api/PluginManager";
import { useState } from "@webpack/common";
type Commit={sha:string;commit:{message:string;author?:{date:string}}};
let request:AbortController|undefined;
function Panel(){
    const [items,set]=useState<Commit[]>([]);
    const [status,report]=useState("");
    async function read(){
        if(!isPluginEnabled("IllegalcordAnnouncements"))return;
        request?.abort();
        const job=request=new AbortController();
        try{
            report("Checking GitHub…");
            const response=await fetch("https://api.github.com/repos/ImHisako/Illegalcord/commits?per_page=10",{
                signal:job.signal,credentials:"omit",redirect:"error",referrerPolicy:"no-referrer"
            });
            if(!response.ok)throw Error();
            const rows:Commit[]=await response.json();
            if(job.signal.aborted)return;
            set(rows.filter(c=>/^[0-9a-f]{40}$/.test(c.sha)&&typeof c.commit?.message==="string"));
            report("Recent project updates");
        }catch{if(!job.signal.aborted) report("GitHub updates unavailable.");}
    }
    return <><Button onClick={read}>Check Illegalcord updates</Button>
        <p><a target="_blank" rel="noreferrer" href="https://github.com/ImHisako/Illegalcord">GitHub</a> · <a target="_blank" rel="noreferrer" href="https://t.me/Illegalcord">Telegram announcements</a></p>
        <p role="status">{status}</p>
        {items.map(c=><p key={c.sha}><a target="_blank" rel="noreferrer" href={"https://github.com/ImHisako/Illegalcord/commit/"+c.sha}>{c.commit.message.split("\n")[0].slice(0,180)}</a></p>)}</>;
}

export default definePlugin({
    name: "IllegalcordAnnouncements",
    description: "Read recent Illegalcord development announcements and open its public GitHub or Telegram channels.",
    authors: [{ name: "irritably", id: 0n }, { name: "HexCord", id: 0n }],
    tags: ["Utility"],
    stop(){request?.abort();request=undefined;},
    settingsAboutComponent: () => isPluginEnabled("IllegalcordAnnouncements") ? <Panel/> : <p>Enable IllegalcordAnnouncements to use these controls.</p>
});
