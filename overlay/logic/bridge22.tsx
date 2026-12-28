// SPDX-License-Identifier: GPL-3.0-or-later
import { copyWithToast, insertTextIntoChatInputBox } from "@utils/discord";
import { saveFile } from "@utils/web";
import { Menu, React, SelectedChannelStore, showToast } from "@webpack/common";
import { registerMessageTool } from "./messageTools";
import { collect, type Row } from "./data22";
import definitions from "./recipes22.json";

type Recipe={op:string;value:string;label:string};
const recipes:Record<string,Recipe>=definitions;
export const localPayload=(name:string)=>JSON.stringify(recipes[name]);
const line=(r:Row)=>r.group+" · "+r.value;
function rank(values:string[]){
    const counts=new Map<string,number>();
    for(const v of values)counts.set(v,(counts.get(v)??0)+1);
    return [...counts].sort((a,b)=>b[1]-a[1]).map(([v,n])=>n+" × "+v);
}
export function processRows(op:string,rows:Row[],query:string,previous:string[]){
    const q=query.trim().toLowerCase();
    const terms=Array.from(q.matchAll(/"([^"]+)"|(\S+)/g),m=>m[1]||m[2]);
    const data=rows.filter(r=>{
        const text=line(r).toLowerCase();
        return op==="filter"?!q||!text.includes(q):op==="search"?terms.every(t=>text.includes(t)):text.includes(q);
    });
    const values=data.map(r=>r.value);
    const lines=data.map(line);
    switch(op){
        case "count":return [data.length+" entries",...rank(values)];
        case "stats":return [data.length+" entries · "+new Set(values).size+" unique · "+new Set(data.map(r=>r.group)).size+" groups","By group",...rank(data.map(r=>r.group)),"By value",...rank(values)];
        case "summary":return rank(values.join(" ").toLowerCase().match(/[\p{L}\d]{4,}/gu)??[]).slice(0,12);
        case "group":{
            const groups=new Map<string,string[]>();
            for(const r of data)groups.set(r.group,[...groups.get(r.group)??[],r.value]);
            return [...groups].map(([g,items])=>g+" ("+items.length+")\n"+items.join("\n"));
        }
        case "diff":{
            const before=new Set(previous.filter(s=>s.toLowerCase().includes(q))),now=new Set(lines);
            return [...lines.filter(l=>!before.has(l)).map(l=>"+ "+l),...previous.filter(l=>!now.has(l)).map(l=>"− "+l)];
        }
        case "sort":return data.sort((a,b)=>a.value.localeCompare(b.value,undefined,{numeric:true})).map(line);
        case "first":case "last":{
            const found=new Map<string,string>();
            for(const r of op==="last"?[...data].reverse():data)if(!found.has(r.group))found.set(r.group,line(r)+"\n"+r.source);
            return [...found.values()];
        }
        case "random":return lines.length?[lines[Math.floor(Math.random()*lines.length)]]:[];
        case "split":return values.join("\n").match(/[\s\S]{1,950}/gu)??[];
        case "detail":return data.map(r=>JSON.stringify(r,null,2));
        case "search":return data.map(r=>line(r)+"\n"+r.source);
        case "highlight":return lines.map(l=>q?l.replaceAll(new RegExp(q.replace(/[.*+?^$()|[\]\\]/g,"\\$&"),"ig"),"【$&】"):l);
        case "copy":case "draft":case "manage":return values;
        default:return lines;
    }
}

export function activate22(name:string,source:string){
    if(!Object.hasOwn(recipes,name)||!source.trim())throw Error("Invalid package");
    const {op,value,label}=recipes[name];
    const memory:string[]=[];
    const timers=new Set<number>();
    let dialog:HTMLDialogElement|undefined,watch:number|undefined;
    let previous:string[]=[],scope="";
    function stopWatch(){if(watch!==undefined)clearInterval(watch);watch=undefined;}
    const release=registerMessageTool(name,(children,{message:m})=>{
        children.push(<Menu.MenuItem id={"hc22-"+name} label={name+" · "+label} action={()=>{
            dialog?.close();
            const panel=dialog=document.createElement("dialog");
            panel.className="hc22-dialog";
            panel.style.cssText="padding:20px;border:1px solid var(--border-normal,#393b42);border-radius:14px;background:var(--background-base-low,#202126);color:var(--text-normal,#eee);width:min(530px,86vw);max-height:78vh;overflow:auto;margin:auto;z-index:9999";
            panel.onclose=()=>panel.remove();
            const el=<K extends keyof HTMLElementTagNameMap,>(tag:K,text="",parent:HTMLElement=panel)=>{
                const n=document.createElement(tag);n.textContent=text;parent.append(n);return n;
            };
            el("strong",name);
            el("p",label+" · Last 200 loaded messages or current cache, up to 1,000 results.").style.cssText="margin:8px 0 12px;font-size:14px";
            const input=el("input");
            input.placeholder=op==="filter"?"Exclude text":op==="search"?'Search words or "exact phrases"':"Filter results";
            input.setAttribute("aria-label",input.placeholder);
            const field="box-sizing:border-box;width:100%;color:inherit;background:rgba(128,128,128,.12);padding:10px;border:none;border-radius:6px;outline:none";
            input.style.cssText=field;
            const message=el("p");
            message.style.cssText="font-size:13px;margin:8px 0";
            const list=el("div");
            list.style.cssText="max-height:32vh;overflow:auto";
            const bar=el("div");
            bar.style.cssText="display:flex;flex-wrap:wrap;gap:6px;margin-top:12px";
            const selected=new Map<number,string>();
            const selectedRows=new Map<number,Row>();
            let rows:Row[]=[],items:string[]=[],limit=50;
            const extra=["timer","note","folder"].includes(op)?el("input","",bar):null;
            if(extra){
                extra.placeholder=op==="timer"?"Delay in minutes":op==="folder"?"Folder":"Note";
                extra.setAttribute("aria-label",extra.placeholder);
                extra.style.cssText=field;
                if(op==="timer"){extra.type="number";extra.value="10";}
            }
            function button(title:string,fn:()=>void,parent:HTMLElement=bar){
                const b=el("button",title,parent);
                b.style.cssText="padding:7px 10px;border-radius:6px;background:rgba(128,128,128,.2);color:inherit;cursor:pointer";
                b.onclick=()=>{try{fn();}catch(e){message.textContent=String(e);}};
                return b;
            }
            function draw(){
                list.replaceChildren();selected.clear();selectedRows.clear();
                message.textContent=items.length?items.length+" results · Select rows or use all results":"No results in this cache";
                items.slice(0,limit).forEach((text,i)=>{
                    const row=el("label","",list);
                    row.style.cssText="display:flex;gap:8px;white-space:pre-wrap;overflow-wrap:anywhere;cursor:pointer;padding:8px 0;font-size:14px";
                    const box=el("input","",row);box.type="checkbox";box.style.flex="none";
                    el("span",text,row);
                    box.onchange=()=>{
                        if(box.checked){selected.set(i,text);selectedRows.set(i,rows[i]);}
                        else{selected.delete(i);selectedRows.delete(i);}
                        message.textContent=selected.size?selected.size+" selected":"All results";
                    };
                });
                if(items.length>limit)button("Show all and reset selection",()=>{limit=items.length;draw();},list);
            }
            if(scope!==m.channel_id){scope=m.channel_id;previous=[];}
            function refresh(){
                rows=collect(value,m);
                if(op==="download")rows=rows.filter(r=>line(r).toLowerCase().includes(input.value.toLowerCase()));
                items=processRows(op,rows,input.value,previous);
                draw();
            }
            const chosen=()=>selected.size?[...selected.values()]:items;
            const text=()=>chosen().join("\n");
            input.oninput=refresh;
            button(op==="random"?"Draw again":"Refresh",refresh);
            if(op==="download")button("Export JSON",()=>saveFile(new File([JSON.stringify(selectedRows.size?[...selectedRows.values()]:rows,null,2)],name+".json",{type:"application/json"})));
            if(op==="draft"||op==="split")button("Insert draft",()=>{
                if(SelectedChannelStore.getChannelId()!==m.channel_id)throw Error("Return to this channel first");
                if(text().length>2000)throw Error("Select fewer rows for your draft");
                if(text()){insertTextIntoChatInputBox(text());panel.close();}
            });
            if(op==="read")button("Read selected",()=>{
                const speech=new SpeechSynthesisUtterance(text().slice(0,2000));
                const local=speechSynthesis.getVoices().find(v=>v.localService);
                if(!local)throw Error("No local voice available");
                speech.voice=local;speechSynthesis.speak(speech);
            });
            if(op==="diff")button("Set baseline",()=>{input.value="";previous=rows.map(line);refresh();message.textContent="Baseline saved for this channel";});
            if(op==="watch"){
                const toggle=button(watch===undefined?"Start alerts":"Stop alerts",()=>{
                    if(watch!==undefined){stopWatch();toggle.textContent="Start alerts";return;}
                    const q=input.value.toLowerCase();
                    const sample=()=>JSON.stringify(collect(value,m).map(line).filter(s=>s.toLowerCase().includes(q)));
                    let last=sample();
                    watch=window.setInterval(()=>{
                        if(SelectedChannelStore.getChannelId()!==m.channel_id)return;
                        try{const next=sample();if(next!==last)notice(name+" · Results changed");last=next;}
                        catch{stopWatch();notice(name+" · Monitor stopped");}
                    },10000);
                    toggle.textContent="Stop alerts";message.textContent="Checking every 10 seconds in this channel";
                });
            }
            if(op==="timer")button("Set reminder",()=>{
                const delay=Number(extra?.value);
                if(!(delay>0&&delay<=1440)||timers.size>=10||!text())throw Error("Choose results and up to 1,440 minutes · 10 reminders max");
                const sample=text().slice(0,160);
                const id=window.setTimeout(()=>{timers.delete(id);notice(name+" · "+sample);},delay*60000);
                timers.add(id);message.textContent="Session reminder set";
            });
            if(["history","save","folder","note"].includes(op)){
                button(op==="history"?"Take snapshot":"Save selection",()=>{
                    if(extra&&!extra.value.trim())throw Error("Enter a "+extra.placeholder.toLowerCase());
                    const prefix=op==="history"?new Date().toLocaleString():extra?.value.trim();
                    if(op==="history")memory.push(prefix+"\n"+text().slice(0,12000));
                    else for(const item of chosen().slice(0,100))memory.push((prefix?prefix+" · ":"")+item);
                    memory.splice(0,Math.max(0,memory.length-100));message.textContent=memory.length+" saved this session";
                });
                button("Saved",()=>{items=memory.filter(v=>v.toLowerCase().includes(input.value.toLowerCase()));if(op==="folder")items.sort();draw();});
                button("Clear saved",()=>{memory.length=0;refresh();});
            }
            if(op==="manage")button("Arrange in selection order",()=>{items=chosen();draw();});
            button(op==="copy"?"Copy values":"Copy results",()=>{if(text())copyWithToast(text(),"Copied");});
            button("Done",()=>panel.close());
            document.body.append(panel);panel.showModal();
            try{refresh();}catch(e){message.textContent=String(e);}
        }}/>);
    });
    return ()=>{release();dialog?.close();stopWatch();timers.forEach(id=>clearTimeout(id));timers.clear();memory.length=0;previous=[];};
}

function notice(text:string){showToast({text});}
