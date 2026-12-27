// SPDX-License-Identifier: GPL-3.0-or-later
import "./PrismPanel.css";

import { React } from "@webpack/common";
import type { ReactNode } from "react";

export const groups: Record<string,string> = /* PD_GROUPS */ {};
export const sources = ["All", "HexCord", "Built-in", "Local", "Sends", "Style", "Chat", "Copy", "Patch"];
export function matchesSource(name:string, filter:string) {
    const group = groups[name];
    if (filter === "HexCord") return !!group;
    if (filter === "Built-in") return !group;
    return filter === "All" || group === filter;
}
export function entry(name:string, card:ReactNode, enabled:boolean) {
    return <div key={name} className="pd-entry" data-enabled={enabled}>
        <div className="pd-byline">
            <span className="pd-type" data-kind={groups[name]}>{groups[name] || "Built-in"}</span>
            <span>{enabled ? "Enabled" : "Off"}</span>
        </div>
        {card}
    </div>;
}

interface Props {
    source:string;
    onSource:(v:string)=>void;
    status:number;
    statuses:string[];
    onStatus:(i:number)=>void;
    search:string;
    onSearch:(s:string)=>void;
    onClear:()=>void;
    total:number;
    enabled:number;
    controls:ReactNode;
    hostFilters:ReactNode;
    changes:ReactNode;
    cards:ReactNode[];
    locked:ReactNode[];
    empty:ReactNode;
    compact:boolean;
    setCompact:(v:boolean)=>void;
}

export function PrismPanel(p: Props) {
    const count=p.cards.length+p.locked.length;
    return <div className={"pd-shell"+(p.compact?" pd-dense":"")}>
        <header className="pd-top">
            <div className="pd-mark" aria-hidden="true">
                <img alt="" width="50" height="50" src="data:image/png;base64,PD_ICON" />
            </div>
            <div><small>HEXCORD</small><h2>Plugins</h2></div>
            <div className="pd-stat"><b>{p.enabled}</b> enabled · {p.total} total</div>
        </header>
        {p.changes}
        <div className="pd-tools">
            <input type="search" placeholder="Search names, commands and descriptions" aria-label="Search plugins" value={p.search} onChange={e=>p.onSearch(e.currentTarget.value)} />
            <select aria-label="Filter by status" value={p.status} onChange={e=>p.onStatus(Number(e.currentTarget.value))}>
                {p.statuses.map((s,i)=><option value={i} key={s}>{s}</option>)}
            </select>
        </div>
        <div role="group" aria-label="Source and behavior" className="pd-pills">
            {sources.map(s=><button type="button" key={s} onClick={()=>p.onSource(s)} aria-pressed={p.source===s}>{s}</button>)}
        </div>
        <div className="pd-sub">
            <span role="status">{count} {count===1?"match":"matches"}</span>
            <button type="button" onClick={p.onClear}>Reset filters</button>
            <button type="button" aria-pressed={p.compact} onClick={()=>p.setCompact(!p.compact)}>Compact view</button>
        </div>
        <details className="pd-options"><summary>Tags &amp; chat controls</summary>{p.hostFilters}{p.controls}</details>
        {p.source==="Sends" && <p className="pd-hint">These commands return text for Discord to send. Check the channel before using one.</p>}
        {p.source==="Patch" && <p className="pd-hint">These plugins change client behavior and may require a restart. Discord updates can break them.</p>}
        {p.source==="Copy" && <p className="pd-hint">Right-click to copy. These actions write to the clipboard only when selected.</p>}
        {p.source==="Local" && <p className="pd-hint">These tools display results locally. Keep private information out of chat inputs.</p>}
        {p.cards.length>0 && <div className="pd-grid">{p.cards}</div>}
        {!count && <div className="pd-empty">{p.empty}</div>}
        {p.locked.length>0 && <details className="pd-options" open={!p.cards.length}>
            <summary>Required by the app or enabled plugins ({p.locked.length})</summary>
            <div className="pd-grid">{p.locked}</div>
        </details>}
    </div>;
}
