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
const paths: Record<string,string> = {
    Local: "M4 5h16v14H4z M7 9l3 3-3 3m6 0h4",
    Sends: "M3 4l18 8-18 8 3-8-3-8zm3 8h15",
    Style: "M12 2l2.8 7.2L22 12l-7.2 2.8L12 22l-2.8-7.2L2 12l7.2-2.8z",
    Chat: "M4 4h16v13H9l-5 4zm4 5h8m-8 4h5",
    Copy: "M8 8h12v13H8z M5 16H3V3h12v2",
    Patch: "M7 7l-5 5 5 5m10-10 5 5-5 5M14 4l-4 16",
    "Built-in": "M3 3h7v7H3zm11 0h7v7h-7zM3 14h7v7H3zm11 0h7v7h-7z"
};
const accents = ["Silver","Crimson","Lavender","Mint"];

export function entry(name:string, card:ReactNode, enabled:boolean) {
    const kind = groups[name] || "Built-in";
    return <div key={name} className="pd-entry" data-enabled={enabled}>
        <div className="pd-byline" title={name}>
            <svg aria-hidden="true" viewBox="0 0 24 24"><path d={paths[kind]} /></svg>
            <span>{kind}</span>
        </div>
        {card}
    </div>;
}

interface Props {
    accent:string;
    onAccent:(value:string)=>void;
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
    const searchBox = React.useRef<HTMLInputElement>(null);
    return <div data-tone={p.accent} className={"pd-shell"+(p.compact?" pd-dense":"")}>
        <header className="pd-top">
            <img alt="" width="44" height="44" src="data:image/png;base64,PD_ICON" />
            <div><h2>HexCord</h2><span>{p.enabled} enabled out of {p.total} plugins</span></div>
            <div className="pd-tones" role="group" aria-label="Library accent">
                {accents.map(tone=><button key={tone} type="button" aria-label={tone} title={tone}
                    data-tone={tone} aria-pressed={tone===p.accent} onClick={()=>p.onAccent(tone)}/>)}
            </div>
        </header>
        {p.changes}
        <div className="pd-tools">
            <label>
                <svg aria-hidden="true" viewBox="0 0 24 24"><circle cx="10" cy="10" r="7"/><path d="m15 15 6 6"/></svg>
                <input ref={searchBox} type="search" placeholder="Search plugins and commands" aria-label="Search plugins" value={p.search}
                    onKeyDown={e=>{if(e.key==="Escape" && p.search){ e.stopPropagation(); e.preventDefault(); p.onSearch(""); }}}
                    onChange={e=>p.onSearch(e.currentTarget.value)} />
            </label>
        </div>
        <div className="pd-filters">
            <select aria-label="Filter by status" value={p.status} onChange={e=>p.onStatus(Number(e.currentTarget.value))}>
                {p.statuses.map((s,i)=><option value={i} key={s}>{s}</option>)}
            </select>
            <div className="pd-tags">{p.hostFilters}</div>
            <select aria-label="Filter by source or behavior" value={p.source} onChange={e=>p.onSource(e.currentTarget.value)}>
                {sources.map(s=><option key={s} value={s}>{s==="All"?"All types":s}</option>)}
            </select>
        </div>
        <div className="pd-sub">
            <span role="status">Plugins · {count}</span>
            <button type="button" onClick={()=>{p.onClear();searchBox.current?.focus();}}>Reset filters</button>
            <button type="button" aria-pressed={p.compact} onClick={()=>p.setCompact(!p.compact)}>Compact view</button>
        </div>
        {p.source==="Sends" && <p className="pd-hint">These commands return text for Discord to send. Check the channel before using one.</p>}
        {p.source==="Patch" && <p className="pd-hint">These plugins change client behavior and may require a restart. Discord updates can break them.</p>}
        {p.source==="Copy" && <p className="pd-hint">Right-click to copy. These actions write to the clipboard only when selected.</p>}
        {p.source==="Local" && <p className="pd-hint">These tools display results locally. Keep private information out of chat inputs.</p>}
        {p.controls && <details className="pd-options"><summary>Chat controls</summary>{p.controls}</details>}
        {p.cards.length>0 && <div className="pd-grid">{p.cards}</div>}
        {!count && <div className="pd-empty">{p.empty}</div>}
        {p.locked.length>0 && <details className="pd-options" open={!p.cards.length}>
            <summary>Required by the app or enabled plugins ({p.locked.length})</summary>
            <div className="pd-grid">{p.locked}</div>
        </details>}
    </div>;
}
