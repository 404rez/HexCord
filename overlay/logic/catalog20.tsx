// SPDX-License-Identifier: GPL-3.0-or-later
import { insertTextIntoChatInputBox } from "@utils/discord";
import { saveFile } from "@utils/web";
import { Menu, MessageActions, React, SelectedChannelStore, showToast } from "@webpack/common";
import { previewText, registerMessageTool } from "./messageTools";

export function proofread(text:string) {
    return text.split(/(```[\s\S]*?```|`[^`]*`|https?:\/\/\S+)/g).map((s,i)=>i%2?s:s
        .replace(/\b(i)(?=\s|$)/g,"I")
        .replace(/\b(don|won|isn|aren|wasn|weren|couldn|shouldn|wouldn|can)t\b/gi,"$1’t")
        .replace(/\b([\w\u2019]+) +\1\b/gi,"$1")
        .replace(/ +([,!?;])/g,"$1")
        .replace(/(^|[.!?] +)[a-z]/g,s=>s.toUpperCase())).join("");
}

const maxSize=16*1024*1024;
async function download(url:string,filename:string,signal:AbortSignal){
    const response=await fetch(url,{signal,credentials:"omit",referrerPolicy:"no-referrer",redirect:"error"});
    if(!response.ok||!response.body)throw Error("Download failed ("+response.status+")");
    const reader=response.body.getReader();
    const parts:Uint8Array<ArrayBuffer>[]=[];
    let size=0;
    try{
        for(;;){
            const {done,value}=await reader.read();
            if(done)break;
            size+=value.length;
            if(size>maxSize)throw Error("Attachment exceeds 16 MiB");
            parts.push(new Uint8Array(value));
        }
        if(!signal.aborted)saveFile(new File(parts,filename.replace(/[^a-z0-9._ -]/gi,"_")));
    }finally{await reader.cancel();}
}
export function startCatalogTool(name:string){
    const marks=new Map<string,string>();
    let transfer:AbortController|undefined;
    let active=true;
    const release=registerMessageTool(name,(children,{message:m})=>{
        if(!m||m.blocked)return;
        const text=m.content??"";
        const preview=(value:string)=>previewText(name,m.channel_id,m.id,text,value);
        const item=(label:string,fn:()=>void)=>children.push(<Menu.MenuItem id={"hc-"+name+"-"+children.length} label={label} action={()=>{if(active)fn();}}/>);
        if(name==="Grammar"&&text)item("Review English grammar",()=>{
            const result=proofread(text);
            preview(result===text?"No suggested edits":result);
        });
        if(name==="RepeatMessages"&&text)item("Repeat as a quoted draft",()=>{
            if(SelectedChannelStore.getChannelId()===m.channel_id)insertTextIntoChatInputBox(text.replace(/^/gm,"> ")+"\n");
        });
        if(name==="ViewRawVariant")item("Preview message fields with masked mentions",()=>preview(JSON.stringify({
            content:text.replace(/<(@[!&]?|#)\d+>/g,"<$1…>"),type:m.type,flags:m.flags,
            attachments:m.attachments?.map((f:any)=>({filename:f.filename,size:f.size,type:f.content_type})),
            embeds:m.embeds?.map((e:any)=>({type:e.type,title:e.rawTitle}))
        },null,2)));
        if(name==="MessageBookmarks"){
            item(marks.has(m.id)?"Remove session bookmark":"Bookmark for this session",()=>{
                if(!marks.delete(m.id)){
                    if(marks.size>=10)marks.delete(marks.keys().next().value!);
                    marks.set(m.id,m.channel_id);
                }
            });
            for(const [messageId,channelId] of marks)if(channelId===m.channel_id)
                item("Jump to bookmark …"+messageId.slice(-6),()=>MessageActions.jumpToMessage({channelId,messageId}));
        }
        if(name!=="ImageSearch"&&name!=="BetterDownload")return;
        for(const f of m.attachments??[]){
            if(!/^https:\/\/(cdn\.discordapp\.com|media\.discordapp\.net)\/attachments\//.test(f.url))continue;
            if(name==="ImageSearch"&&f.width)for(const [engine,url] of [["TinEye","https://tineye.com/search?url="],["Yandex","https://yandex.com/images/search?rpt=imageview&url="]])
                item("Send "+f.filename+" URL to "+engine,()=>window.open(url+encodeURIComponent(f.url),"_blank","noopener,noreferrer"));
            if(name==="BetterDownload"&&f.size<=maxSize)item("Save "+f.filename+" ("+f.size+" bytes)",()=>{
                transfer?.abort();
                const job=transfer=new AbortController();
                void download(f.url,f.filename,AbortSignal.any([job.signal,AbortSignal.timeout(30000)])).catch(e=>{
                    if(!job.signal.aborted)showToast({text:String(e)});
                });
            });
        }
    });
    return ()=>{active=false;transfer?.abort();marks.clear();release();};
}
