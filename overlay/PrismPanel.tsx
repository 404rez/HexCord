// SPDX-License-Identifier: GPL-3.0-or-later
import "./PrismPanel.css";
import { Community } from "../../../../prismdock/community";

import { React } from "@webpack/common";
import type { ReactNode } from "react";

export const groups: Record<string,string> = /* PD_GROUPS */ {};
const origins: Record<string,string> = /* PD_ORIGINS */ {};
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
        {origins[name] && <small className="pd-origin" data-origin={origins[name]}>Source · {origins[name]}</small>}
        {kind === "Sends" && <small className="pd-disclosure">Check outgoing text before sending.</small>}
        {kind === "Patch" && <small className="pd-disclosure">Changes client code. A restart may be needed.</small>}
    </div>;
}

function Picker({label,items,selected,choose,multi=false,searchable=multi}:{
    label:string; items:readonly string[]; selected:string[]; choose:(item:string)=>void; multi?:boolean; searchable?:boolean;
}) {
    const [open,setOpen]=React.useState(false);
    const [query,setQuery]=React.useState("");
    const root=React.useRef<HTMLDivElement>(null);
    const trigger=React.useRef<HTMLButtonElement>(null);
    const id=React.useId();
    const filtered=items.filter(s=>s.toLowerCase().includes(query.toLowerCase()));
    const close=()=>{setOpen(false);setQuery("");};
    React.useEffect(()=>{
        if(!open)return;
        const outside=(e:PointerEvent)=>{if(!root.current?.contains(e.target as Node))close();};
        document.addEventListener("pointerdown",outside,true);
        const menu=root.current?.querySelector<HTMLElement>(".pd-popup");
        menu?.querySelector<HTMLElement>("input, [aria-checked=true]")?.focus({preventScroll:true});
        const selected=menu?.querySelector<HTMLElement>(":focus");
        const choices=menu?.querySelector<HTMLElement>(".pd-choices");
        if(choices && selected && choices.contains(selected))
            choices.scrollTop=Math.max(0,selected.offsetTop+selected.offsetHeight-choices.clientHeight+6);
        return ()=>document.removeEventListener("pointerdown",outside,true);
    },[open]);
    return <div ref={root} className={"pd-picker"+((multi?" pd-tags":"")+(searchable?" pd-searchable":""))}
        onBlur={e=>{if(!e.currentTarget.contains(e.relatedTarget))close();}}
        onKeyDown={e=>{
            if(e.key==="Escape" && open){e.stopPropagation();e.preventDefault();close();trigger.current?.focus();return;}
            if(e.key==="Enter" && e.target instanceof HTMLInputElement){
                e.preventDefault();
                e.currentTarget.querySelector<HTMLButtonElement>(".pd-choice")?.click();
                return;
            }
            if(e.key!=="ArrowUp" && e.key!=="ArrowDown")return;
            e.preventDefault();e.stopPropagation();
            if(!open){setOpen(true);return;}
            const opts=Array.from(e.currentTarget.querySelectorAll<HTMLButtonElement>(".pd-choice"));
            const i=opts.indexOf(e.target as HTMLButtonElement);
            opts[e.key==="ArrowDown"?(i+1)%opts.length:i<=0?opts.length-1:i-1]?.focus();
        }}>
        <button type="button" className="pd-trigger" ref={trigger} aria-label={label}
            aria-expanded={open} aria-controls={open?id:undefined} onClick={()=>open?close():setOpen(true)}>
            <span>{selected.length?selected.join(", "):label}</span>
            <svg width="16" height="16" viewBox="0 0 16 16" aria-hidden="true"><path d="M3 6l5 5 5-5" fill="none" stroke="currentColor" strokeWidth="1.6"/></svg>
        </button>
        {open && <div id={id} role="group" aria-label={label} className="pd-popup" onMouseDown={e=>{if(e.target===e.currentTarget)e.preventDefault();}}>
            {searchable && <div className="pd-picker-search"><input aria-label={multi?"Search tags":"Search types"} placeholder={multi?"Search tags":"Search types"} value={query} onChange={e=>{setQuery(e.currentTarget.value);root.current?.querySelector(".pd-choices")?.scrollTo(0,0);}}/></div>}
            <div className="pd-choices" role={multi?"group":"radiogroup"} aria-label={label}>
            {filtered.map(item=><button type="button" className="pd-choice" key={item}
                role={multi?"checkbox":"radio"} aria-checked={selected.includes(item)}
                onClick={()=>{choose(item);if(!multi){close();trigger.current?.focus();}}}>
                {item}<i aria-hidden="true">{selected.includes(item)?"\u2713":""}</i>
            </button>)}
            </div>
            {!filtered.length && <span role="status" className="pd-hint">No matches</span>}
        </div>}
    </div>;
}

const related: Record<string,string> = /* PD_RELATED */ {};
export function matchesRelated(name:string,search:string) {
    return related[search.toLowerCase().replace(/[^a-z0-9]/g,"")]===name;
}
const catalog:[string,string[],string,string][] = /* PD_CATALOG */ [];
function Catalog({find}:{find:(target:string)=>void}) {
    const [query,setQuery]=React.useState("");
    const [page,setPage]=React.useState(0);
    const matches=catalog.filter(row=>row.join(" ").toLowerCase().includes(query.trim().toLowerCase()));
    return <section className="pd-catalog">
        <p>Source index only. Catalog-only entries cannot run. Some built-ins depend on the platform.</p>
        <div className="pd-tools"><label><input type="search" aria-label="Search catalog" placeholder="Search names or projects" value={query}
            onChange={e=>{setQuery(e.currentTarget.value);setPage(0);}}/></label></div>
        <div className="pd-sub"><span role="status">{matches.length} matches</span>
            <button type="button" disabled={!page} onClick={()=>setPage(page-1)}>Previous</button>
            <button type="button" disabled={(page+1)*30>=matches.length} onClick={()=>setPage(page+1)}>Next</button></div>
        {matches.slice(page*30,page*30+30).map(([name,repos,state,target])=><div key={name}>
            <strong>{name}</strong><span>{state}{target && <> &middot; <button className="pd-related" type="button" onClick={()=>find(target)}>Find {target}</button></>}</span><small>{repos.join(", ")}</small>
        </div>)}
    </section>;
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
    tagOptions:readonly string[];
    tags:string[];
    onTags:(tags:string[])=>void;
    changes:ReactNode;
    cards:ReactNode[];
    locked:ReactNode[];
    empty:ReactNode;
    compact:boolean;
    setCompact:(v:boolean)=>void;
}

export function PrismPanel(p: Props) {
    // Discord centers a narrow content column within its scroll pane. Only
    // borrow symmetric space inside that pane, never the sidebar or viewport.
    const shell = React.useRef<HTMLDivElement>(null);
    React.useLayoutEffect(() => {
        const panel = shell.current;
        const column = panel?.parentElement;
        if (!panel || !column) return;
        let pane = column.parentElement;
        while (pane && pane !== document.body && !/^(auto|scroll|overlay)$/.test(getComputedStyle(pane).overflowY))
            pane = pane.parentElement;
        if (!pane || pane === document.body) return;
        const scroller = pane;
        const measure = () => {
            const rect = column.getBoundingClientRect();
            const left = scroller.getBoundingClientRect().left + scroller.clientLeft;
            const gap = Math.min(rect.left - left, left + scroller.clientWidth - rect.right);
            const extra = Math.max(0, Math.floor(Math.min(gap - 22, (1280 - rect.width) / 2)));
            panel.style.setProperty("--pd-extra", extra + "px");
        };
        measure();
        const observer = new ResizeObserver(measure);
        observer.observe(scroller);
        observer.observe(column);
        return () => observer.disconnect();
    }, []);
    const [community,openCommunity]=React.useState(false);
    const [browse,setBrowse]=React.useState(false);
    const count=p.cards.length+p.locked.length;
    const searchBox = React.useRef<HTMLInputElement>(null);
    return <div ref={shell} data-tone={p.accent} className={"pd-shell"+(p.compact?" pd-dense":"")}>
        <header className="pd-top">
            <img alt="" width="44" height="44" src="data:image/png;base64,PD_ICON" />
            <div><h2>HexCord</h2><span>{p.enabled} enabled out of {p.total} plugins</span>
                <button type="button" className="pd-catalog-link" onClick={()=>{openCommunity(false);setBrowse(!browse);}}>{browse?"Back to plugins":"Source catalog ("+catalog.length+")"}</button></div>
            <button type="button" className="pd-store" onClick={()=>{setBrowse(false);openCommunity(!community);}}>{community?"Back to library":"Community plugins"}</button>
        </header>
        {p.changes}
        {community?<Community/>:browse?<Catalog find={target=>{p.onClear();p.onSearch(target);setBrowse(false);requestAnimationFrame(()=>searchBox.current?.focus());}}/>:<>
        <div className="pd-tools">
            <label>
                <svg aria-hidden="true" viewBox="0 0 24 24"><circle cx="10" cy="10" r="7"/><path d="m15 15 6 6"/></svg>
                <input ref={searchBox} type="search" placeholder="Search plugins and commands" aria-label="Search plugins" value={p.search}
                    onKeyDown={e=>{if(e.key==="Escape" && p.search){ e.stopPropagation(); e.preventDefault(); p.onSearch(""); }}}
                    onChange={e=>p.onSearch(e.currentTarget.value)} />
            </label>
        </div>
        <div className="pd-filters">
            <Picker label="Filter by status" items={p.statuses} selected={[p.statuses[p.status]]} choose={s=>p.onStatus(p.statuses.indexOf(s))}/>
            <Picker label="Filter by tags" items={p.tagOptions} selected={p.tags} multi
                choose={s=>p.onTags(p.tags.includes(s)?p.tags.filter(t=>t!==s):[...p.tags,s])}/>
            <Picker searchable label="Filter by source or behavior" items={sources.map(s=>s==="All"?"All types":s)}
                selected={[p.source==="All"?"All types":p.source]} choose={s=>p.onSource(s==="All types"?"All":s)}/>
        </div>
        <div className="pd-sub">
            <span role="status">Plugins · {count}</span>
            <button type="button" onClick={()=>{p.onClear();searchBox.current?.focus();}}>Reset filters</button>
            <button type="button" aria-pressed={p.compact} onClick={()=>p.setCompact(!p.compact)}>Compact view</button>
        </div>
        <div className="pd-shortcuts" role="group" aria-label="Voice and screen sharing preferences">
            <button type="button" onClick={()=>document.dispatchEvent(new Event("hc-mic-prefs"))}>Microphone settings</button>
            <button type="button" onClick={()=>document.dispatchEvent(new Event("hc-stream-prefs"))}>Screen sharing settings</button>
        </div>
        {p.source==="Sends" && <p className="pd-hint">These plugins prepare or check outgoing messages. Review their settings before sending.</p>}
        {p.source==="Patch" && <p className="pd-hint">These plugins change client behavior and may require a restart. Discord updates can break them.</p>}
        {p.source==="Copy" && <p className="pd-hint">Right-click to copy. These actions write to the clipboard only when selected.</p>}
        {p.source==="Local" && <p className="pd-hint">These tools display results locally. Keep private information out of chat inputs.</p>}
        <details className="pd-options">
            <summary>Library and chat controls</summary>
            <div className="pd-preferences">
                <span>Library accent</span>
                <Picker label="Library accent" items={accents} selected={[p.accent]} choose={p.onAccent}/>
            </div>
            {p.controls}
        </details>
        {p.cards.length>0 && <div className="pd-grid">{p.cards}</div>}
        {!count && <div className="pd-empty">{p.empty}</div>}
        {p.locked.length>0 && <details className="pd-options" open={!p.cards.length}>
            <summary>Required by the app or enabled plugins ({p.locked.length})</summary>
            <div className="pd-grid">{p.locked}</div>
        </details>}
        </>}
    </div>;
}
