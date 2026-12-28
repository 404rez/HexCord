// SPDX-License-Identifier: GPL-3.0-or-later
import { insertTextIntoChatInputBox } from "@utils/discord";
import { saveFile } from "@utils/web";
import { Menu, React, SelectedChannelStore, showToast } from "@webpack/common";
import { collect } from "./data22";
import { registerMessageTool, previewText } from "./messageTools";

export function summarize(lines:string[]){
    const words=(s:string)=>s.toLowerCase().match(/\p{L}{4,}/gu)??[];
    const freq=new Map<string,number>();
    for(const s of lines)for(const w of words(s))freq.set(w,(freq.get(w)??0)+1);
    return lines.map((s,i)=>({s,i,score:words(s).reduce((sum,w)=>sum+Math.log(1+freq.get(w)!),0)/Math.sqrt(s.length||1)}))
        .sort((a,b)=>b.score-a.score).slice(0,4).sort((a,b)=>a.i-b.i).map(x=>x.s.slice(0,300)).join("\n");
}
export function catalog22(name:string){
    const tabs=new Map<string,string>();
    let curtain:HTMLDialogElement|undefined;
    const release=registerMessageTool(name,(children,{message:m})=>{
        const s=window.getSelection()?.toString().trim()||m.content||"";
        function add(label:string,action:()=>void){
            children.push(<Menu.MenuItem id={"hc-catalog-"+name+"-"+children.length} label={name+" · "+label} action={action}/>);
        }
        function save(data:string,ext="json"){
            if(!data||data==="[]")return notice("No matching data loaded");
            saveFile(new File([data],name+"-"+m.id+"."+ext,{type:ext==="json"?"application/json":"text/css"}));
        }
        function draft(value:string){
            if(value&&SelectedChannelStore.getChannelId()===m.channel_id)insertTextIntoChatInputBox(value.slice(0,1900));
            else notice("No draft available here");
        }
        switch(name){
            case "ChromeTabs":{
                const path="/channels/"+(m.guild_id||"@me")+"/"+m.channel_id+"/"+m.id;
                add(tabs.has(path)?"Close tab":"Save tab",()=>{
                    if(tabs.has(path))tabs.delete(path);
                    else if(tabs.size<20)tabs.set(path,m.author.username+" · "+s.slice(0,40));
                    else notice("Close a tab first");
                });
                for(const [url,title] of tabs)add(title,()=>{history.pushState(null,"",url);window.dispatchEvent(new PopStateEvent("popstate"));});
                break;
            }
            case "CreateTheme":add("Export accent stylesheet",()=>{
                const hex=s.match(/#[0-9a-f]{6}\b/i)?.[0];
                if(!hex)return notice("Select a color such as #5865f2");
                save(":root, .theme-dark, .theme-light { --brand-500: "+hex+"; --text-link: "+hex+"; --brand-experiment: "+hex+"; }","css");
            });break;
            case "IdlePage":add("Show away screen",()=>{
                curtain?.close();
                const d=curtain=document.createElement("dialog");
                d.style.cssText="position:fixed;inset:0;width:100vw;height:100vh;max-width:none;max-height:none;background:#141519;color:#eee;border:0;display:grid;place-items:center;margin:0";
                const b=document.createElement("button");b.textContent="Away · Return to Discord";b.style.cssText="color:inherit;font-size:22px;cursor:pointer";
                b.onclick=()=>d.close();d.onclose=()=>d.remove();d.append(b);document.body.append(d);d.showModal();
            });break;
            case "ServerCloner":add("Save visible channel blueprint",()=>save(JSON.stringify(collect("channel",m),null,2)));break;
            case "ServerFolderIcons":add("Save icon index",()=>save(JSON.stringify(collect("icon",m),null,2)));break;
            case "ExpressionCloner":add("Save emoji sheet",()=>save(JSON.stringify(collect("expression",m).map(r=>({tag:r.value,url:"https://cdn.discordapp.com/emojis/"+r.source+(r.value.startsWith("<a:")?".gif":".png")})),null,2)));break;
            case "SummarizeAI":add("Extract highlights locally",()=>previewText(name,m.channel_id,m.id,m.content,summarize(collect("text",m).slice(-80).map(r=>r.value))));break;
            case "PrivateBrowser":add("Search on DuckDuckGo",()=>window.open("https://duckduckgo.com/?q="+encodeURIComponent(s.slice(0,400)),"_blank","noopener,noreferrer"));break;
            case "SelfReactCommand":add("Draft reaction emoji",()=>draft((m.reactions??[]).map((r:any)=>r.emoji.id?"<"+(r.emoji.animated?"a":"")+":"+r.emoji.name+":"+r.emoji.id+">":r.emoji.name).join(" ")));break;
            case "TsundereTalk":add("Draft playful reply",()=>draft(s.replace(/^(\p{L})/u,"$1-$1")+"… It's not like I care or anything!"));break;
        }
    });
    return ()=>{release();tabs.clear();curtain?.close();};
}

function notice(text:string){showToast({text});}
