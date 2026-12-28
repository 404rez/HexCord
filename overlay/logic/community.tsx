// SPDX-License-Identifier: GPL-3.0-or-later
// HexCord adapters for CopyFolderId (sadan4) and GamingBlue (ih8js-git).
// Copyright (c) 2024 Vendicated and contributors. Original sources linked in packages.json.
import { addContextMenuPatch, removeContextMenuPatch } from "@api/ContextMenu";
import { getMany, set, del } from "@api/DataStore";
import { copyWithToast } from "@utils/discord";
import { Menu, React, showToast } from "@webpack/common";
import { activateText } from "./text17";
import { activateAction } from "./action17";
import { activateInterface } from "./interface17";
import { activateInterface18 } from "./interface18";
import { activateAction18 } from "./action18";
import { activateText18 } from "./text18";
import { activateInterface19 } from "./interface19";
import { activateAction19 } from "./action19";
import { activateText19 } from "./text19";
import { getPlaceholder, changePlaceholder } from "./interface20";
import { activate20 } from "./community20";
import { activate22, localPayload } from "./bridge22";
import { activate21 } from "./bridge21";
import { Picker } from "./Picker";
import packages from "./packages.json";
import directory from "./directory.json";
import scanned from "./discovery21.json";
import extracted from "./members17.json";

const members: Record<string,string[]> = extracted;
const leads = scanned.map(([repo,label,phase,count,...names])=>{
    const entries=[...new Set([...names,...members[repo]??[]])];
    return {repo,label,phase,count:Number(count),entries,terms:[repo,label,phase,...entries].join(" ").toLowerCase()};
});

type Pack = typeof packages[number];
type Local = { source:string; enabled:boolean };
const key=(p:Pack)=>"hexcord.addon."+p.name;
const installed=new Map<string,Local>();
const cleanup=new Map<string,()=>void>();
const failures=new Map<string,string>();
const subscribers=new Set<()=>void>();
let busy="Loading local add-ons", generation=0;
function notify(){for(const fn of subscribers)fn();}
async function verify(p:Pack,source:string){
    if(typeof source!=="string"||!source||source.length>300000)throw Error("Invalid package size");
    const bytes=await crypto.subtle.digest("SHA-256",new TextEncoder().encode(source));
    const hash=Array.from(new Uint8Array(bytes),b=>b.toString(16).padStart(2,"0")).join("");
    if(hash!==p.sha)throw Error("Source differs from the reviewed version");
}
function highlight(source:string){
    const color=source.match(/\.vc-gaming-blue\s*\{\s*color:\s*(#[\da-f]{6})/i)?.[1];
    if(!color||!CSS.highlights)throw Error("Text highlights unavailable");
    const style=document.createElement("style");
    style.textContent="::highlight(hc-gaming){color:"+color+"}";
    const marks=new Highlight();
    const selector='[id^="message-content-"]';
    const ranges=new Map<Element,Range[]>();
    function scan(el:Element){
        for(const old of ranges.get(el)??[])marks.delete(old);
        ranges.delete(el);
        if(!el.isConnected)return;
        const walker=document.createTreeWalker(el,NodeFilter.SHOW_TEXT);
        const items:Range[]=[];
        for(let node=walker.nextNode();node;node=walker.nextNode()){
            for(const m of (node.nodeValue??"").matchAll(/\bgaming\b/gi)){
                const range=new Range();
                range.setStart(node,m.index!);range.setEnd(node,m.index!+m[0].length);
                marks.add(range);items.push(range);
            }
        }
        if(items.length)ranges.set(el,items);
    }
    const watcher=new MutationObserver(changes=>{
        const changed=new Set<Element>();
        for(const change of changes){
            const parent=change.target instanceof Element?change.target:change.target.parentElement;
            const row=parent?.closest(selector);
            if(row)changed.add(row);
            for(const el of change.addedNodes)if(el instanceof Element){
                if(el.matches(selector))changed.add(el);
                el.querySelectorAll(selector).forEach(x=>changed.add(x));
            }
        }
        for(const el of ranges.keys())if(!el.isConnected)changed.add(el);
        changed.forEach(scan);
    });
    document.querySelectorAll(selector).forEach(scan);
    watcher.observe(document.body,{childList:true,subtree:true,characterData:true});
    CSS.highlights.set("hc-gaming",marks);
    document.head.append(style);
    return ()=>{watcher.disconnect();CSS.highlights.delete("hc-gaming");style.remove();ranges.clear();};
}
// Adapted from broroeror/HideMicMutedNotice and kikkudayo/hideGifCategories.
function filterElements(p:Pack,source:string){
    const notice=p.kind==="Notice";
    const needle=notice?source.match(/default: "([^"]+)"/)?.[1]:source.match(/text === "([^"]+)"/)?.[1];
    if(!needle)throw Error("Unsupported filter definition");
    const attr=notice?"data-hc-mute-notice":"data-hc-gif-category";
    const selector=notice?'[class*="notice"]':'div[role="button"]:has(span[class*="categoryName"])';
    const style=document.createElement("style");
    style.textContent="["+attr+'="hide"]{display:none!important}['+attr+'="keep"]{position:relative!important;left:auto!important;width:auto!important;margin-inline:12px!important}';
    const picker='[class*="gifPicker" i],[class*="expressionPicker"],[id*="gif-picker" i]';
    function update(el:Element){
        if(notice){
            if(el.textContent?.toLowerCase().includes(needle!))el.setAttribute(attr,"hide");
            else el.removeAttribute(attr);
            return;
        }
        const buttons=Array.from(el.querySelectorAll(selector));
        const favorite=buttons.find(b=>b.querySelector('span[class*="categoryName"]')?.textContent?.trim()===needle);
        for(const b of buttons){
            if(!favorite)b.removeAttribute(attr);
            else b.setAttribute(attr,b===favorite?"keep":"hide");
        }
    }
    const root=notice?selector:picker;
    const watcher=new MutationObserver(changes=>{
        const dirty=new Set<Element>();
        for(const change of changes){
            const target=change.target instanceof Element?change.target:change.target.parentElement;
            const parent=target?.closest(root);
            if(parent)dirty.add(parent);
            for(const node of change.addedNodes)if(node instanceof Element){
                if(node.matches(root))dirty.add(node);
                node.querySelectorAll(root).forEach(el=>dirty.add(el));
            }
        }
        dirty.forEach(update);
    });
    document.head.append(style);
    document.querySelectorAll(root).forEach(update);
    watcher.observe(document.body,{childList:true,subtree:true,characterData:true});
    return ()=>{watcher.disconnect();style.remove();document.querySelectorAll("["+attr+"]").forEach(el=>el.removeAttribute(attr));};
}
function activate(p:Pack,source:string){
    if(p.generation===22)return activate22(p.name,source);
    if(p.generation===21)return activate21(p.name,source);
    if(p.generation===20)return activate20(p.name,p.kind,source);
    if(p.generation===19){
        if(p.kind==="Action")return activateAction19(p.name,source);
        if(p.kind==="Text")return activateText19(p.name,source);
        if(p.kind==="Interface")return activateInterface19(p.name,source);
        throw Error("Unsupported package type");
    }
    if(p.generation===18){
        if(p.kind==="Action")return activateAction18(p.name,source);
        if(p.kind==="Text")return activateText18(p.name,source);
        if(p.kind==="Interface")return activateInterface18(p.name,source);
        throw Error("Unsupported package type");
    }
    if(p.kind==="Text")return activateText(p.name,source);
    if(p.kind==="Action")return activateAction(p.name,source);
    if(p.kind==="Interface"||p.kind==="Palette")return activateInterface(p.name,source,p.kind);
    if(p.kind==="Notice"||p.kind==="Picker")return filterElements(p,source);
    if(p.kind==="Menu"){
        const label=source.match(/label="([^"]+)"/)?.[1];
        const nav=source.match(/"([\w-]+-context)"\(/)?.[1];
        if(!nav||!label)throw Error("Unsupported menu definition");
        const patch:Parameters<typeof addContextMenuPatch>[1]=(children,props)=>{
            const id=props?.folderId;
            if(id!=null&&/^\d+$/.test(String(id)))children.push(<Menu.MenuItem id="hc-copy-folder-id" label={label} action={()=>void copyWithToast(String(id)).catch(()=>showToast({text:"Could not copy the folder ID."}))}/>);
        };
        addContextMenuPatch(nav,patch);
        return ()=>{removeContextMenuPatch(nav,patch);};
    }
    if(p.kind==="Highlight")return highlight(source);
    if(p.kind!=="Style"||/@import|url\s*\(/i.test(source))throw Error("Unsupported stylesheet");
    const style=document.createElement("style");
    style.dataset.hcCommunity=p.name;
    // Follow Discord's CSS module suffix changes for distinctive class names.
    style.textContent=source.replace(/\.(quickswitcher|expandedFolderIconWrapper|closedFolderIconWrapper|pictureInPicture|videoWrapper|channelTextArea|attachWrapper|stackedBars|cooldownWrapper|scrollableContainer)_{1,2}[\da-f]{5}\b/g,'[class*="$1_"]');
    document.head.append(style);
    return ()=>style.remove();
}
function release(name:string){cleanup.get(name)?.();cleanup.delete(name);}
function report(p:Pack,error:unknown){
    failures.set(p.name,error instanceof Error?error.message:"Operation failed");
}
export async function startCommunity(){
    stopCommunity();
    const token=++generation;
    busy="Checking local add-ons";notify();
    let rows:(Local|undefined)[];
    try{rows=await getMany<Local|undefined>(packages.map(key));}
    catch{
        if(token===generation){busy="Local storage unavailable. Restart to retry.";notify();}
        return;
    }
    for(const [index,p] of packages.entries()){
        try{
            const data=rows[index];
            if(token!==generation)return;
            if(!data)continue;
            installed.set(p.name,{source:data.source,enabled:false});
            await verify(p,data.source);
            if(token!==generation)return;
            if(data.enabled===true){
                cleanup.set(p.name,activate(p,data.source));
                installed.set(p.name,data);
            }
        }catch(e){if(token===generation)report(p,e);}
    }
    if(token===generation){busy="";notify();}
}
export function stopCommunity(){
    generation++;
    for(const name of cleanup.keys())release(name);
    installed.clear();failures.clear();busy="Stopped";notify();
}
type Operation="Install"|"Enable"|"Disable"|"Remove";
async function change(batch:Pack[],op:Operation){
    if(busy)return;
    const token=generation;
    for(const p of batch)failures.delete(p.name);
    if(op==="Install"){
        let next=0,completed=0;
        async function worker(){
            while(token===generation&&next<batch.length){
                const p=batch[next++];
                if(completed%10===0){
                    busy="Downloading · "+completed+" of "+batch.length+" complete";
                    notify();
                }
                try{
                    if(installed.has(p.name))continue;
                    const response=p.kind==="Local tool"?new Response(localPayload(p.name)):await fetch("https://raw.githubusercontent.com/"+p.path,{
                        credentials:"omit",redirect:"error",referrerPolicy:"no-referrer",signal:AbortSignal.timeout(15000)
                    });
                    if(!response.ok||!response.body)throw Error("Download failed ("+response.status+")");
                    const reader=response.body.getReader();
                    const decoder=new TextDecoder("utf-8",{fatal:true,ignoreBOM:true});
                    let source="",size=0;
                    try{
                        while(true){
                            const chunk=await reader.read();
                            if(chunk.done)break;
                            size+=chunk.value.byteLength;
                            if(size>300000||token!==generation)throw Error("Download stopped or too large");
                            source+=decoder.decode(chunk.value,{stream:true});
                        }
                        source+=decoder.decode();
                    }finally{await reader.cancel().catch(()=>{});}
                    await verify(p,source);
                    if(token!==generation)return;
                    const data={source,enabled:false};
                    await set(key(p),data);
                    if(token===generation)installed.set(p.name,data);
                }catch(e){if(token===generation)report(p,e);}
                finally{completed++;}
            }
        }
        await Promise.all(Array.from({length:Math.min(batch.length,4)},worker));
        if(token===generation){busy="";notify();}
        return;
    }
    for(const [i,p] of batch.entries()){
        if(token!==generation)return;
        busy=op+" · "+(i+1)+" of "+batch.length+" · "+p.name;notify();
        try{
            const local=installed.get(p.name);
            if(local){
                if(op==="Remove"){
                    await del(key(p));
                    if(token===generation){release(p.name);installed.delete(p.name);}
                }else{
                    const enabled=op==="Enable";
                    if(enabled===local.enabled)continue;
                    if(enabled)await verify(p,local.source);
                    if(token!==generation)return;
                    const undo=enabled?activate(p,local.source):undefined;
                    if(undo)cleanup.set(p.name,undo);
                    try{await set(key(p),{...local,enabled});}
                    catch(e){if(undo&&cleanup.get(p.name)===undo)release(p.name);throw e;}
                    if(token!==generation)return;
                    if(!enabled)release(p.name);
                    installed.set(p.name,{...local,enabled});
                }
            }
        }catch(e){if(token===generation)report(p,e);}
    }
    if(token===generation){busy="";notify();}
}

function Source({p}:{p:Pack}){
    if(p.kind==="Local tool")return <span>HexCord · Offline tool</span>;
    const [owner,repo,rev,...path]=p.path.split("/");
    return <a target="_blank" rel="noreferrer" aria-label={"Source by "+owner} href={"https://github.com/"+owner+"/"+repo+"/blob/"+rev+"/"+path.join("/")}>{owner} ↗</a>;
}
const filters=["All plugins","External only","Exclude visual add-ons"];
const pluginFilters=[...filters,...[...new Set(packages.map(p=>p.kind))].sort()];
const repositoryFilters=["Remaining","Has adaptations","Unavailable or no source","All scanned projects"];

export function Community(){
    const [,refresh]=React.useReducer((n:number)=>n+1,0);
    const [query,search]=React.useState("");
    const [selected,select]=React.useState<string[]>([]);
    const [review,show]=React.useState<Pack[]|null>(null);
    const [ack,agree]=React.useState(false);
    const [tab,switchTab]=React.useState("Browse");
    const [kind,filterKind]=React.useState("All plugins");
    const [page,move]=React.useState(0);
    const [scope,setScope]=React.useState("Remaining");
    const heading=React.useRef<HTMLHeadingElement>(null);
    const [summary,status]=React.useState("");
    React.useEffect(()=>{subscribers.add(refresh);refresh();return ()=>{subscribers.delete(refresh);};},[]);
    React.useEffect(()=>{heading.current?.focus();},[review]);
    const words=query.trim().toLowerCase().split(/\s+/);
    const matches=(s:string)=>words.every(w=>s.toLowerCase().includes(w));
    const cards=packages.filter(p=>(kind==="All plugins"||kind===p.kind||
        (kind==="Exclude visual add-ons"&&!["Style","Palette","Interface"].includes(p.kind))||
        (kind==="External only"&&p.kind!=="Local tool"))&&matches([p.name,p.description,p.kind,p.path.split("/")[0],p.license??""].join(" "))&&
        (tab==="Installed"?installed.has(p.name):!installed.has(p.name)));
    const checked=new Set(selected);
    const batch=packages.filter(p=>checked.has(p.name)&&!installed.has(p.name));
    const visible=new Set(cards);
    const offscreen=batch.filter(p=>!visible.has(p)).length;
    const sources=tab==="Directory"?leads.filter(item=>
        (scope==="All scanned projects" || (scope==="Remaining"?!item.count:scope==="Has adaptations"?item.count>0:!item.phase.startsWith("scanned")))&&
        words.every(w=>item.terms.includes(w))):[];
    const perPage=24;
    const total=tab==="Directory"?sources.length:cards.length;
    const pageCount=Math.max(1,Math.ceil(total/perPage));
    const currentPage=Math.min(page,pageCount-1);
    const start=currentPage*perPage;
    function go(to:number){
        move(to);
        document.querySelector(".pd-market-title")?.scrollIntoView({block:"start"});
    }
    function reset(){agree(false);show(null);}
    async function install(){
        if(!ack||busy||!review?.length)return;
        const batch=review;
        await change(batch,"Install");
        const failed=batch.filter(p=>!installed.has(p.name));
        move(0);status("Installed "+(batch.length-failed.length)+" of "+batch.length+". New add-ons are off. Open Installed to enable them.");
        select(prev=>[...new Set([...prev.filter(n=>!installed.has(n)),...failed.map(p=>p.name)])]);reset();
    }
    return <section className="pd-community" aria-label="Community plugins">
        {review&&<><h3 ref={heading} tabIndex={-1}>Review {review.length} selected add-ons</h3>
        <p className="pd-notice"><strong>Third-party software.</strong> Check each author and source. Versions 2.0–2.2 run local adaptations limited to the features described here.</p></>}
        <p role="status">{busy||summary}</p>
        {[...failures].map(([name,why])=><p key={name} role="alert">{name} · {why}</p>)}
        {review?<><p>External downloads come from GitHub. Offline tools use bundled definitions. HexCord verifies each pinned version, stores it locally and leaves it disabled. A matching checksum does not guarantee safety.</p>
            {review.map(p=><article key={p.name}><div><strong>{p.name}</strong> · {p.kind}<p>{p.description}</p>
                <Source p={p}/> · {p.license??(p.kind==="Style"?"Changes Discord styling · Apache-2.0":p.kind==="Picker"?"Local adapter · MIT":"Local adapter · GPL-3.0-or-later")}</div></article>)}
            <label><input type="checkbox" disabled={!!busy} checked={ack} onChange={e=>agree(e.currentTarget.checked)}/> I reviewed the selected add-ons and trust their authors.</label>
            <div className="pd-actions"><button disabled={!!busy} onClick={reset}>Cancel</button>
                <button className="pd-primary" disabled={!ack||!!busy||!review.length} onClick={install}>Install selected ({review.length})</button></div></>:<>
        <nav className="pd-tabs" aria-label="Community sections">{["Browse","Installed","Directory"].map(t=>{
            const count=t==="Installed"?installed.size:t==="Directory"?directory.length:packages.length-installed.size;
            return <button key={t} aria-label={t+" ("+count+")"} aria-pressed={t===tab} onClick={()=>{switchTab(t);filterKind("All plugins");move(0);search("");setScope("Remaining");status("");}}>
                {t} <span>{count.toLocaleString()}</span></button>;
        })}
        {tab==="Browse"&&<div className="pd-bulk">
            <button aria-label="Select all matching" disabled={!cards.length||!!busy} onClick={()=>select([...new Set([...selected,...cards.map(p=>p.name)])])}>Select all</button>
            {!!batch.length&&<>
                <button aria-label="Clear selection" disabled={!!busy} onClick={()=>select([])}>Clear</button>
                <button className="pd-primary" disabled={!!busy} onClick={()=>show(batch)}>Review &amp; install ({batch.length})</button>
                {offscreen>0&&<small>{offscreen} outside filter</small>}
            </>}
        </div>}</nav>
        <div className="pd-tools">
            <label><svg aria-hidden="true" viewBox="0 0 24 24"><circle cx="10" cy="10" r="7"/><path d="m15 15 6 6"/></svg>
                <input type="search" value={query} aria-label="Search community" placeholder={tab==="Directory"?"Search projects":"Search plugins"} onChange={e=>{search(e.currentTarget.value);move(0);}}/></label>
            {tab==="Directory"?
                <Picker label="Repository status" items={repositoryFilters} selected={[scope]} choose={v=>{setScope(v);move(0);}}/>:
                <Picker label="Filter plugins" items={pluginFilters} selected={[kind]} choose={v=>{filterKind(v);move(0);}}/>}
        </div>
        {tab==="Directory"?<>
            {!sources.length&&<p className="pd-empty">No repositories match this search and status.</p>}
            <div className="pd-grid">{sources.slice(start,start+perPage).map(({repo,label,entries,phase,count})=>{
                const [owner,project]=repo.split("/");
                const names=entries.filter(n=>n.toLowerCase()!==project.toLowerCase()).sort((a,b)=>Number(matches(b))-Number(matches(a)));
                return <article key={repo} className="pd-project">
                    <div className="pd-card-meta"><Glyph kind="Repository"/>{label.replace(/ plugins$/i,"").replace(/^betterdiscord$/i,"BetterDiscord").replace(/^enmity$/i,"Enmity")}
                        <span title={phase}>{count?count+" adapted":phase.startsWith("scanned")?"Source only":phase==="no supported source"?"No source":"Unavailable"}</span></div>
                    <a className="pd-repo" href={"https://github.com/"+repo} target="_blank" rel="noreferrer"><span>{owner}/</span>{project}</a>
                    {!!names.length&&<p>{names.slice(0,3).join(", ")}{names.length>3&&" +"+(names.length-3)}</p>}
                </article>;
            })}</div>
        </>:<>
        {!cards.length&&<p className="pd-empty">{query||kind!=="All plugins"?"No matches. Try another search.":tab==="Installed"?"No community add-ons installed.":"All available add-ons installed."}</p>}
        <div className="pd-grid">{cards.slice(start,start+perPage).map(p=>{
            const local=installed.get(p.name);
            const title=p.kind==="Local tool"?p.name.replace(/^Local/,"").replace(/([a-z])([A-Z])/g,"$1 $2"):p.name;
            return <article key={p.name} data-enabled={local?.enabled} data-selected={!local&&checked.has(p.name)}>
                <div className="pd-card-meta"><Glyph kind={p.kind}/>{p.kind}
                    {local?<><button className="pd-trash" title="Remove" aria-label={"Remove "+p.name} disabled={!!busy} onClick={()=>change([p],"Remove")}><Glyph kind="Remove"/></button>
                        <button aria-label={(local.enabled?"Disable ":"Enable ")+p.name} aria-pressed={local.enabled} className="pd-power" disabled={!!busy} onClick={()=>change([p],local.enabled?"Disable":"Enable")}/></>:
                        <input title="Select for installation" aria-label={"Select "+p.name} type="checkbox" checked={checked.has(p.name)} disabled={!!busy}
                            onChange={e=>select(e.currentTarget.checked?[...selected,p.name]:selected.filter(n=>n!==p.name))}/>}
                </div>
                {local?<strong>{title}</strong>:<button className="pd-review" title={"Review "+title} disabled={!!busy} aria-label={"Review "+p.name} onClick={()=>show([p])}>{title}</button>}
                <p>{p.description}</p>
                {local?.enabled&&p.name==="CustomMessagePlaceholder"&&<label>Composer placeholder
                    <input type="text" maxLength={120} defaultValue={getPlaceholder()} onChange={e=>changePlaceholder(e.currentTarget.value)}/>
                </label>}
            </article>;
        })}</div></>}
        {pageCount>1&&<div className="pd-actions"><span>{total.toLocaleString()} {tab==="Directory"?"repositories":"plugins"}</span>
            <button disabled={!currentPage} onClick={()=>go(currentPage-1)}>Previous</button>
            <small>{currentPage+1} / {pageCount}</small>
            <button disabled={currentPage+1>=pageCount} onClick={()=>go(currentPage+1)}>Next</button></div>}
        </>}
    </section>;
}

const symbols:Record<string,string>={
    Remove:"M4 6h16M9 6V3h6v3M6 6l1 15h10l1-15M10 10v7m4-7v7",
    Repository:"M6 3h13v18H6a3 3 0 0 1-3-3V6a3 3 0 0 1 3-3Zm-3 15a3 3 0 0 1 3-3h13M8 7h6",
    Menu:"M4 6h16M4 12h16M4 18h16",
    Highlight:"m4 14 10-10 6 6-10 10H4Zm3-3 6 6M3 21h8",
    Style:"M4 4h16v7H4zM16 11v4h-4v6",
    Palette:"M12 2a10 10 0 1 0 0 20c4 0 0-6 4-6h2c6 0 5-14-6-14ZM7 10h1m3-4h1m4 3h1",
    Lookup:"M17 10a7 7 0 1 1-14 0 7 7 0 1 1 14 0Zm-2 5 6 6",
    Interface:"M3 4h18v16H3zM3 9h18m-12 0v11",
    Text:"M4 7V4h16v3M12 4v16m-4 0h8",
    Collection:"M5 3h14v18l-7-5-7 5z",
    Action:"m14 2-11 12h8l-1 8 11-13h-8z"
};
function Glyph({kind}:{kind:string}){
    return <svg viewBox="0 0 24 24" aria-hidden="true"><path d={symbols[kind]??"M3 4h18v16H3zM7 9l3 3-3 3m6 0h4"}/></svg>;
}
