// HexCord adaptation of Kittycord · src/kittycordplugins/usageStats/index.tsx
/*
 * Copyright (c) 2025 Vendicated and contributors
 * SPDX-License-Identifier: GPL-3.0-or-later
 */
import definePlugin from "@utils/types";
import { Button } from "@components/Button";
import * as DataStore from "@api/DataStore";
import { useState, useEffect } from "@webpack/common";
type Entry = { day:string; version:string; starts:number; minutes:number; };
const key = "hc-usage-stats-v1";
const version = "1.7";
let timer: ReturnType<typeof setInterval> | undefined;
let failed = false;
export function aggregate(history:Entry[], day:string, starting:boolean) {
    const copy=history.filter(entry=>entry.day!==day || entry.version!==version);
    const prior=history.find(entry=>entry.day===day && entry.version===version);
    return [...copy,{day,version,starts:(prior?.starts??0)+Number(starting),minutes:(prior?.minutes??0)+Number(!starting)}].slice(-90);
}
async function tick(starting=false) {
    if (!starting && (document.hidden || !document.hasFocus())) return;
    try {
        await DataStore.update<Entry[]>(key,(rows=[])=>aggregate(rows,new Date().toISOString().slice(0,10),starting));
        failed=false;
    } catch { failed=true; }
}
function Panel() {
    const [data,set]=useState<Entry[]>([]);
    const [message,report]=useState("");
    async function read(){
        try{
            set(await DataStore.get<Entry[]>(key)??[]);
            report(failed?"Storage update failed. Some activity may be missing.":"");
        }catch{report("Usage history unavailable.");}
    }
    useEffect(()=>{void read();},[]);
    async function reset(){
        if (!confirm("Clear this client's HexCord usage history?")) return;
        try { await DataStore.del(key);failed=false;set([]);report("Cleared."); }
        catch { report("Could not clear usage history."); }
    }
    return <>
        <p>Across accounts on this client. Each start counts one activation. Focus is sampled every minute. The latest 90 daily version records are retained.</p>
        <Button onClick={read}>Refresh</Button><Button onClick={reset}>Clear history</Button>
        <p role="status">{message}</p>
        <p>{new Set(data.map(d=>d.day)).size} active days · {data.reduce((n,r)=>n+r.minutes,0)} focused minutes</p>
        <div style={{maxHeight:280,overflow:"auto"}}><table style={{width:"100%",textAlign:"left"}}>
            <thead><tr><th>UTC day</th><th>Version</th><th>Starts</th><th>Minutes</th></tr></thead>
            <tbody>{[...data].reverse().map(d=><tr key={d.day+d.version}><td>{d.day}</td><td>{d.version}</td><td>{d.starts}</td><td>{d.minutes}</td></tr>)}</tbody>
        </table></div></>;
}

export default definePlugin({
    name: "UsageStats",
    description: "View local HexCord usage by day and version, including starts and minutes in focus. No telemetry leaves this device.",
    authors: [{ name: "Kittycord", id: 0n }, { name: "HexCord", id: 0n }],
    tags: ["Utility"],
    settingsAboutComponent:Panel,
    start(){void tick(true);timer=setInterval(()=>void tick(),60000);},
    stop(){clearInterval(timer);timer=undefined;}
});
