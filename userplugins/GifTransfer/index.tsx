/*
 * Vencord, a Discord client mod
 * Copyright (c) 2026 Vendicated and contributors
 * SPDX-License-Identifier: GPL-3.0-or-later
 */
// Adapted from TestCord GifTransfer by nnenaza and x2b, and OpenCord.
// Retains backup, deduplication and verification without writing to Discord.
import { update } from "@api/DataStore";
import { Button } from "@components/Button";
import definePlugin from "@utils/types";
import { saveFile } from "@utils/web";
import { UserSettingsProtoStore, UserStore, useState, useStateFromStores } from "@webpack/common";
import { gifUrl, saved, Saved } from "../HeartGifs/store";

let enabled = false, generation = 0;
const account = () => UserStore.getCurrentUser()?.id;
export function parseBackup(data: unknown) {
    const list = Array.isArray(data) ? data : (data as { gifs?: unknown })?.gifs;
    if (!Array.isArray(list) || list.length > 10000) throw Error("Invalid GIF backup");
    const incoming = new Map<string,Saved>();
    for (const row of list) {
        const raw = typeof row === "string" ? row : row?.url;
        const url = typeof raw === "string" ? gifUrl(raw) : undefined;
        if (!url || incoming.has(url)) continue;
        const folder = typeof row?.folder === "string" ? row.folder.trim().slice(0,40) : "";
        incoming.set(url,{url,folder:folder || "Imported"});
    }
    return { rows:[...incoming.values()], skipped:list.length-incoming.size };
}
export function merge(existing:Saved[], incoming:Saved[]) {
    const known = new Set(existing.map(r=>r.url));
    const missing = incoming.filter(r=>!known.has(r.url));
    const add = missing.slice(0,Math.max(0,1000-existing.length));
    return { add, present:incoming.length-missing.length, overflow:missing.length-add.length };
}
function Transfer({ owner }:{ owner:string }) {
    const [report,status] = useState("Review a GifTransfer or SaveFavoriteGIFs JSON file, or copy your cached public favorites.");
    const [rows,review] = useState<Saved[]>([]);
    const [busy,lock] = useState(false);
    const token = generation;
    const valid = () => enabled && token===generation && owner===account();
    async function run(task:()=>Promise<void>) {
        if (busy || !valid()) return;
        lock(true);
        try { await task(); }
        catch { if(valid()) status("Unable to process this backup. Choose a JSON file up to 2 MiB with at most 10,000 links."); }
        finally { if(valid()) lock(false); }
    }
    async function inspect(file?:File) {
        review([]);
        if (file && file.size>2097152) throw Error("Too large");
        const data = file ? JSON.parse(await file.text()) : Object.keys(UserSettingsProtoStore.frecencyWithoutFetchingLatest?.favoriteGifs?.gifs ?? {});
        const parsed = parseBackup(data);
        const plan = merge(await saved(owner),parsed.rows);
        if (!valid()) return;
        review(plan.add);
        status(plan.present+" already saved · "+plan.add.length+" new · "+parsed.skipped+" unsupported or duplicate · "+plan.overflow+" over capacity");
    }
    async function importLinks() {
        let count=0;
        await update<Saved[]>("hc-public-gifs:"+owner,(existing=[])=>{
            if (!valid()) return existing;
            const {add}=merge(existing,rows);
            count=add.length;
            return existing.concat(add);
        });
        if(!valid()) return;
        const check=merge(await saved(owner),rows);
        review([]);
        status("Added "+count+" · Verified "+check.present+" of "+rows.length+" selected links.");
    }
    async function backup() {
        const gifs=await saved(owner);
        if(!valid()) return;
        if(!gifs.length) return status("HeartGifs has no local links.");
        saveFile(new File([JSON.stringify({version:2,exportedAt:new Date().toISOString(),totalGifs:gifs.length,gifs},null,2)],"heart-gifs.json",{type:"application/json"}));
    }
    return <div style={{display:"grid",gap:10}}>
        <p>Destination: HeartGifs on this device. Existing folders stay intact. Discord favorites are unchanged.</p>
        <input type="file" aria-label="Review JSON GIF backup" disabled={busy} accept=".json" onChange={e=>{
            const file=e.currentTarget.files?.[0];
            e.currentTarget.value="";
            if(file) void run(()=>inspect(file));
        }}/>
        <Button disabled={busy} onClick={()=>run(()=>inspect())}>Review cached favorites</Button>
        <Button disabled={busy} variant="secondary" onClick={()=>run(backup)}>Export HeartGifs backup</Button>
        <p role="status">{report}</p>
        {!!rows.length && <>
            <div style={{maxHeight:180,overflowY:"auto",overflowWrap:"anywhere"}}>{rows.map(row=><p key={row.url}>{row.folder} · {row.url}</p>)}</div>
            <Button disabled={busy} onClick={()=>run(importLinks)}>Import {rows.length} links locally</Button>
            <Button disabled={busy} variant="secondary" onClick={()=>review([])}>Discard selection</Button>
        </>}
    </div>;
}
function Panel(){
    const owner=useStateFromStores([UserStore],account);
    return enabled && owner ? <Transfer key={owner} owner={owner}/> : <p>Enable GifTransfer and sign in to transfer GIFs.</p>;
}
function invalidate(){generation++;}
export default definePlugin({
    name:"GifTransfer",
    description:"Review, import and verify public GIF backups in HeartGifs. Export local links and folders as JSON.",
    authors:[{name:"nnenaza and x2b",id:0n},{name:"HexCord",id:0n}],
    tags:["Media"],
    dependencies:["HeartGifs"],
    start(){enabled=true;},
    stop(){enabled=false;invalidate();},
    flux:{LOGOUT:invalidate},
    settingsAboutComponent:Panel
});
