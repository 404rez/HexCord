// SPDX-License-Identifier: GPL-3.0-or-later
import { React } from "@webpack/common";

export function Picker({label,items,selected,choose,multi=false,searchable=multi}:{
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
