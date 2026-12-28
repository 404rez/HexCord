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
import packages from "./packages.json";
import directory from "./directory.json";
import extracted from "./members17.json";

const members: Record<string,string[]> = extracted;
const leads = directory.map(([repo,label])=>({repo,label,terms:[repo,label,...members[repo]??[]].join(" ").toLowerCase()}));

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
                busy="Downloading · "+completed+" of "+batch.length+" complete";notify();
                try{
                    if(installed.has(p.name))continue;
                    const response=await fetch("https://raw.githubusercontent.com/"+p.path,{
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
    const [owner,repo,rev,...path]=p.path.split("/");
    return <a target="_blank" rel="noreferrer" href={"https://github.com/"+owner+"/"+repo+"/blob/"+rev+"/"+path.join("/")}>Source by {owner} ↗</a>;
}
export function Community(){
    const [,refresh]=React.useReducer((n:number)=>n+1,0);
    const [query,search]=React.useState("");
    const [selected,select]=React.useState<string[]>([]);
    const [review,show]=React.useState<Pack[]|null>(null);
    const [ack,agree]=React.useState(false);
    const [tab,switchTab]=React.useState("Browse");
    const [kind,filterKind]=React.useState("All");
    const [page,move]=React.useState(0);
    const heading=React.useRef<HTMLHeadingElement>(null);
    const [summary,status]=React.useState("");
    React.useEffect(()=>{subscribers.add(refresh);refresh();return ()=>{subscribers.delete(refresh);};},[]);
    React.useEffect(()=>{heading.current?.focus();},[review]);
    const words=query.trim().toLowerCase().split(/\s+/);
    const matches=(s:string)=>words.every(w=>s.toLowerCase().includes(w));
    const cards=packages.filter(p=>(kind==="All"||kind===p.kind||(kind==="New in 1.9"&&p.generation===19)||(kind==="New in 1.8"&&p.generation===18))&&matches([p.name,p.description,p.kind,p.path.split("/")[0]].join(" "))&&
        (tab==="Installed"?installed.has(p.name):!installed.has(p.name)));
    const checked=new Set(selected);
    const batch=packages.filter(p=>checked.has(p.name)&&!installed.has(p.name));
    const visible=new Set(cards);
    const offscreen=batch.filter(p=>!visible.has(p)).length;
    const sources=tab==="Directory"?leads.filter(item=>words.every(w=>item.terms.includes(w))):[];
    function reset(){agree(false);show(null);}
    async function install(){
        if(!ack||busy||!review?.length)return;
        const batch=review;
        await change(batch,"Install");
        const failed=batch.filter(p=>!installed.has(p.name));
        status("Installed "+(batch.length-failed.length)+" of "+batch.length+". New add-ons are off. Open Installed to enable them.");
        select(prev=>[...new Set([...prev.filter(n=>!installed.has(n)),...failed.map(p=>p.name)])]);reset();
    }
    return <section className="pd-community" aria-label="Community plugins">
        <h3 ref={heading} tabIndex={-1}>{review?"Review "+review.length+" selected add-ons":"Community plugins"}</h3>
        <p className="pd-notice"><strong>Third-party software.</strong> These add-ons are made by independent authors, not HexCord. Review the source, permissions and author before installing. Only install add-ons you trust.</p>
        <p role="status">{busy||summary}</p>
        {[...failures].map(([name,why])=><p key={name} role="alert">{name} · {why}</p>)}
        {review?<><p>Downloads come from GitHub. HexCord verifies each pinned version, stores it locally and leaves it disabled. A matching checksum does not guarantee safety.</p>
            {review.map(p=><article key={p.name}><div><strong>{p.name}</strong> · {p.kind}<p>{p.description}</p>
                <Source p={p}/> · {p.license??(p.kind==="Style"?"Changes Discord styling · Apache-2.0":p.kind==="Picker"?"Local adapter · MIT":"Local adapter · GPL-3.0-or-later")}</div></article>)}
            <label><input type="checkbox" disabled={!!busy} checked={ack} onChange={e=>agree(e.currentTarget.checked)}/> I reviewed the selected add-ons and trust their authors.</label>
            <div className="pd-choices"><button disabled={!!busy} onClick={reset}>Cancel</button>
                <button disabled={!ack||!!busy||!review.length} onClick={install}>Install selected ({review.length})</button></div></>:<>
        <div className="pd-choices">{["Browse","Installed","Directory"].map(t=><button key={t} aria-pressed={t===tab} onClick={()=>{switchTab(t);filterKind("All");move(0);search("");status("");}}>
            {t} ({t==="Installed"?installed.size:t==="Directory"?directory.length:packages.length-installed.size})</button>)}</div>
        <div className="pd-tools"><label><input type="search" value={query} aria-label="Search community" placeholder={tab==="Directory"?"Search projects or indexed plugin names":"Search name or author"} onChange={e=>{search(e.currentTarget.value);move(0);}}/></label></div>
        {tab!=="Directory"&&<div className="pd-choices" role="group" aria-label="Filter by add-on type">
            {["All","New in 1.9","New in 1.8",...new Set(packages.map(p=>p.kind))].map(k=><button key={k} aria-pressed={kind===k} onClick={()=>filterKind(k)}>{k}</button>)}
            <span>{cards.length} matching</span>
        </div>}
        {tab==="Directory"?<>
            <p>Public repository leads only. These may contain multiple plugins, duplicates or incompatible code. Unreviewed projects cannot be installed here.</p>
            <div className="pd-choices"><span>{sources.length} matches</span>
                <button disabled={!page} onClick={()=>move(page-1)}>Previous</button>
                <button disabled={(page+1)*25>=sources.length} onClick={()=>move(page+1)}>Next</button></div>
            {sources.slice(page*25,page*25+25).map(({repo,label})=><article key={repo}>
                <div><a href={"https://github.com/"+repo} target="_blank" rel="noreferrer">{repo} ↗</a>
                    {members[repo]&&<p>{members[repo].filter(name=>!query.trim()||matches(name)||matches(repo+" "+label)).slice(0,12).join(" · ")}</p>}</div>
                <span>{label} · Source only</span></article>)}
        </>:<>
        {tab==="Browse"&&<div className="pd-choices">
            <button disabled={!cards.length||!!busy} onClick={()=>select([...new Set([...selected,...cards.map(p=>p.name)])])}>Select all matching</button>
            {offscreen>0&&<span>{offscreen} selected outside this filter</span>}
            <button disabled={!selected.length||!!busy} onClick={()=>select([])}>Clear selection</button>
            <button disabled={!batch.length||!!busy} onClick={()=>show(batch)}>Review &amp; install ({batch.length})</button></div>}
        {!cards.length&&<p>{query?"No matches. Try another search.":tab==="Installed"?"No community add-ons installed.":"All available add-ons installed."}</p>}
        {cards.map(p=>{
            const local=installed.get(p.name);
            return <article key={p.name}><div><label>{!local&&<input type="checkbox" checked={checked.has(p.name)} disabled={!!busy}
                onChange={e=>select(e.currentTarget.checked?[...selected,p.name]:selected.filter(n=>n!==p.name))}/>} <strong>{p.name}</strong></label> · {p.kind}
                <p>{p.description}</p><Source p={p}/></div>
                {local?<div className="pd-choices"><button aria-label={(local.enabled?"Disable ":"Enable ")+p.name} disabled={!!busy} onClick={()=>change([p],local.enabled?"Disable":"Enable")}>{local.enabled?"Disable":"Enable"}</button>
                    <button aria-label={"Remove "+p.name} disabled={!!busy} onClick={()=>change([p],"Remove")}>Remove</button></div>:
                    <button disabled={!!busy} aria-label={"Review "+p.name} onClick={()=>show([p])}>Review</button>}</article>;
        })}</>}
        </>}
    </section>;
}
