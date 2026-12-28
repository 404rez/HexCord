// SPDX-License-Identifier: GPL-3.0-or-later
import { insertTextIntoChatInputBox } from "@utils/discord";
import { saveFile } from "@utils/web";
import { Menu, React, SelectedChannelStore, showToast } from "@webpack/common";
import { registerMessageTool, previewText } from "./messageTools";
import { format21 } from "./bridge21";

export function catalog21(name:string){
    let running=true;
    const hidden=new Set<string>();
    const history=new Map<string,string>();
    const pending=new Set<number>();
    const style=document.createElement("style");
    style.dataset.catalog21=name;
    if(name==="NoNitroUpsell"){
        style.textContent='[class*="nitroUpsell"],[class*="premiumUpsell"],[class*="upsellContainer_"],[aria-label*="Try Nitro"]{display:none!important}';
        document.head.append(style);
        return ()=>style.remove();
    }
    const remove=registerMessageTool(name,(items,{message:m})=>{
        if(!m||m.blocked||!/^\d+$/.test(m.id)||!/^\d+$/.test(m.channel_id))return;
        const id=String(m.id);
        const text=String(m.content??"");
        const author=String(m.author?.globalName||m.author?.username||"");
        const add=(label:string,callback:()=>void)=>{
            items.push(<Menu.MenuItem id={"hc-catalog21-"+name+"-"+items.length} label={label} action={()=>{
                if(running)callback();
            }}/>);
        };
        const display=(s:string)=>previewText(name,m.channel_id,id,text,s);
        const draft=(s:string)=>{
            if(SelectedChannelStore.getChannelId()===m.channel_id)insertTextIntoChatInputBox(s);
        };
        const remember=(key:string,entry:string)=>{
            if(!history.has(key)&&history.size>=50)history.delete(history.keys().next().value!);
            history.set(key,name==="Exporter"?entry:entry.slice(0,4000));
        };
        switch(name){
            case "AutoVaporwave":if(text)add("Draft fullwidth version",()=>draft(format21("full",text,m)));break;
            case "AfkMode":add("Draft away notice with a 30-minute return time",()=>draft("I'm away until <t:"+Math.floor(Date.now()/1000+1800)+":t>."));break;
            case "AutoReply":
                for(const reply of ["Thanks for letting me know.","I'll check and get back to you."])
                    add("Draft · "+reply,()=>draft(author+", "+reply));
                break;
            case "FullUserInChatbox":add("Draft author name with profile link",()=>draft(author+" ("+format21("userUrl",text,m)+")"));break;
            case "AntiNickname":add("Compare nickname with account name",()=>display(format21("nickname",text,m)));break;
            case "Exporter":
                add("Collect message for export",()=>{remember(id,format21("jsonMsg",text,m));showToast({text:history.size+" collected"});});
                if(history.size)add("Export "+history.size+" selected messages to JSON",()=>saveFile(new File(["["+[...history.values()].join(",")+"]"],"selection.json",{type:"application/json"})));
                add("Clear export selection",()=>history.clear());
                break;
            case "FakeDeleteMessage":case "DoNotLeak":{
                const blur=name==="DoNotLeak";
                const refresh=()=>{
                    style.textContent=[...hidden].map(key=>'[id="message-content-'+key+'"]{'+(blur?'filter:blur(14px);user-select:none':'display:none!important')+'}').join("\n");
                    if(!style.isConnected)document.head.append(style);
                };
                add(blur?"Redact text locally":"Remove text locally",()=>{hidden.add(id);refresh();});
                if(hidden.size)add("Restore all · "+name,()=>{hidden.clear();refresh();});
                break;
            }
            case "FavouriteAnything":
                for(const [key,title] of [["userUrl","profile"],["jump","message"],["files","attachments"]]){
                    if(key==="files"&&!m.attachments?.length)continue;
                    add("Favorite "+title+" for this session",()=>remember(key+id,title+" · "+format21(key,text,m)));
                }
                if(history.size)add("View session favorites",()=>display([...history.values()].join("\n")));
                break;
            case "ReactionLogger":
                add("Compare current reaction totals",()=>{
                    const current=format21("react",text,m)||"No reactions";
                    display("Previous snapshot\n"+(history.get(id)??"None")+"\nCurrent\n"+current);
                    remember(id,current);
                });
                break;
            case "ScheduledMessages":
                for(const minutes of [5,30,60])add("Prepare draft in "+minutes+" minutes",()=>{
                    if(pending.size>=10)return showToast({text:"Ten drafts already scheduled"});
                    const timer=window.setTimeout(()=>{
                        pending.delete(timer);
                        if(!running)return;
                        remember(id,text);
                        showToast({text:"Scheduled draft ready in HexCord text tools"});
                    },minutes*60000);
                    pending.add(timer);
                    showToast({text:"Draft scheduled for this session"});
                });
                for(const [key,value] of history)add("Insert ready draft …"+key.slice(-5),()=>{draft(value);history.delete(key);});
                break;
            case "TranslatePremium":{
                const selected=window.getSelection();
                const node=document.getElementById("message-content-"+id);
                if(!node||!selected||!node.contains(selected.anchorNode)||!node.contains(selected.focusNode)||selected.isCollapsed)break;
                const passage=selected.toString().slice(0,800);
                for(const language of ["es","de","fr","ja"])add("Google Translate selection → "+language,()=>{
                    window.open("https://translate.google.com/?sl=auto&tl="+language+"&op=translate&text="+encodeURIComponent(passage),"_blank","noopener,noreferrer");
                });
            }
        }
    });
    return ()=>{running=false;remove();style.remove();pending.forEach(t=>clearTimeout(t));history.clear();hidden.clear();};
}
