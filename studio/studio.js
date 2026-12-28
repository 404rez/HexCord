"use strict";
const byId = id => document.getElementById(id);
const defaults = ["sunsetChat","pastelMentions"];
const cacheKey = "hexcord.style.v1";
let saved;
try { saved = JSON.parse(localStorage.getItem(cacheKey) ?? localStorage.getItem("prismdock.style.v1")); } catch {}
const enabled = new Set((Array.isArray(saved) ? saved : defaults).filter(id => Object.hasOwn(styles,id)));
const preview = document.head.appendChild(document.createElement("style"));
const controls = new Map();
function update() {
    const css = Object.keys(styles).filter(id=>enabled.has(id)).map(id=>styles[id][2]).join("\n");
    preview.textContent = css ? "@scope (article) {\n"+css+"\n}" : "";
    controls.forEach((box,id)=>box.checked = enabled.has(id));
    byId("summary").textContent = enabled.size+" of "+controls.size+" selected · "+new Blob([css]).size+" bytes";
    byId("download").disabled = enabled.size===0;
    try { localStorage.setItem(cacheKey,JSON.stringify([...enabled])); } catch {}
    return css;
}
for (const [id,[name,description]] of Object.entries(styles)) {
    const label = document.createElement("label");
    const title = document.createElement("div");
    title.textContent = name.replace(/([a-z])([A-Z])/g,"$1 $2");
    title.appendChild(document.createElement("span")).textContent = description;
    const box = document.createElement("input");
    box.type = "checkbox";
    box.onchange = () => { if(box.checked) enabled.add(id); else enabled.delete(id); update(); };
    controls.set(id,box);
    label.append(title,box);
    byId("options").append(label);
}
byId("reset").onclick=()=>{enabled.clear();defaults.forEach(id=>enabled.add(id));update();};
byId("clear").onclick=()=>{enabled.clear();update();};
byId("download").onclick=()=>{
    const link=document.createElement("a");
    link.download="HexCord.css";
    link.href=URL.createObjectURL(new Blob(["/* HexCord · OpenCord / MallCord contributors · GPL-3.0 */\n",update()],{type:"text/css"}));
    link.click();
    setTimeout(()=>URL.revokeObjectURL(link.href),1000);
};
update();
const select=byId("source");
for(const project of [...new Set(catalog.flatMap(row=>row[2]))].sort()) select.add(new Option(project,project));
let results=[],shown=0;
function more(){
    const fragment=document.createDocumentFragment();
    for(const [id,name,projects,entries,flags,aliases,versions] of results.slice(shown,shown+40)){
        const row=document.createElement("details");
        const summary=row.appendChild(document.createElement("summary"));
        summary.textContent=name;
        row.appendChild(document.createElement("p")).textContent="Build · "+(coverage[id]??"Catalog only");
        summary.appendChild(document.createElement("span")).textContent=entries+" entries · "+versions+" source versions";
        if(aliases.length>1) row.appendChild(document.createElement("p")).textContent="Names · "+aliases.join(", ");
        row.appendChild(document.createElement("p")).textContent=projects.join(" · ");
        row.appendChild(document.createElement("p")).textContent=flags.length?"Review signals · "+flags.join(", "):"No scanned signals found. Unverified.";
        fragment.append(row);
    }
    byId("rows").append(fragment);
    shown+=40;
    byId("more").hidden=shown>=results.length;
}
function filter(){
    const q=byId("query").value.toLowerCase().trim();
    const f=byId("signal").value;
    const inclusion=byId("coverage").value;
    results=catalog.filter(([id,,repos,n,flags,aliases,v])=>
        (!inclusion||inclusion===(coverage[id]??"Catalog only"))&&(!select.value||repos.includes(select.value))&&(!q||id.includes(q)||aliases.some(a=>a.toLowerCase().includes(q)))&&
        (!f||(f==="copies"?n>1:f==="variants"?v>1:flags.includes(f))));
    byId("count").textContent=results.length+" groups · "+results.reduce((n,r)=>n+r[3],0)+" entries across all sources";
    byId("rows").replaceChildren();
    shown=0;more();
}
byId("more").onclick=more;
for(const id of ["query","source","signal","coverage"])byId(id).oninput=filter;
for(const id of ["studio","browse"])byId(id).onclick=()=>{
    const browsing=id==="browse";
    byId("workspace").hidden=browsing;
    byId("directory").hidden=!browsing;
    byId("studio").setAttribute("aria-pressed",String(!browsing));
    byId("browse").setAttribute("aria-pressed",String(browsing));
    if(browsing)filter();
};
