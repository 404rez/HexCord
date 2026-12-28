// HexCord adaptation of OpenCord · src/equicordplugins/moreStickers/index.tsx
/*
 * Vencord, a Discord client mod
 * Copyright (c) 2024 Vendicated and contributors
 * SPDX-License-Identifier: GPL-3.0-or-later
 */
import { isPluginEnabled } from "@api/PluginManager";
import definePlugin, { OptionType } from "@utils/types";
import { definePluginSettings } from "@api/Settings";
import { Button } from "@components/Button";
import { ChannelStore, DraftType, SelectedChannelStore, UploadHandler, Modal, closeModal, openModal, TextInput, showToast, useState } from "@webpack/common";
interface Pack { name:string; items:{name:string;url:string}[]; }
const key="hc-stickers";
const settings=definePluginSettings({ packs:{ type:OptionType.CUSTOM,default:[] as Pack[] } });
function Panel(){
    const { packs }=settings.use(["packs"]);
    const [name,type]=useState("");
    const [busy,wait]=useState(false);
    async function add(files:File[]){
        wait(true);
        try {
            const items:Pack["items"]=[];
            for(const f of files.slice(0,24)){
                if(!/^image\/(png|webp|jpeg)$/.test(f.type) || f.size>512000) continue;
                const bmp=await createImageBitmap(f);
                const c=document.createElement("canvas");
                const scale=Math.min(1,256/Math.max(bmp.width,bmp.height));
                c.width=Math.max(1,bmp.width*scale);c.height=Math.max(1,bmp.height*scale);
                c.getContext("2d")?.drawImage(bmp,0,0,c.width,c.height);bmp.close();
                items.push({name:f.name,url:c.toDataURL("image/webp",0.8)});
            }
            const next=[...packs,{name,items}];
            if(!items.length || JSON.stringify(next).length>1500000) throw Error();
            if(isPluginEnabled("MoreStickers")) settings.store.packs=next;
        }catch{showToast({text:"Use PNG, JPEG or WebP under 500 KiB each. Library limit is 1.5 MB."});}
        finally{wait(false);}
    }
    function attach(url:string){
        if(!url.startsWith("data:image/webp;base64,") || !isPluginEnabled("MoreStickers")) return;
        const channel=ChannelStore.getChannel(SelectedChannelStore.getChannelId());
        if(!channel) return;
        const data=Uint8Array.from(atob(url.split(",")[1]),s=>s.charCodeAt(0));
        closeModal(key);
        UploadHandler.promptToUpload([new File([data],"sticker.webp",{type:"image/webp"})],channel,DraftType.ChannelMessage);
    }
    return <><TextInput value={name} onChange={type} placeholder="New pack name" aria-label="New pack name"/>
        <input aria-label="Add local sticker pack" disabled={busy || !name.trim()} type="file" multiple accept="image/webp,image/png,image/jpeg"
            onChange={e=>add(Array.from(e.target.files ?? []))}/>
        {packs.map((pack,i)=><div key={i}><p>{pack.name}</p>
            {pack.items.map((item,k)=><button key={k} onClick={()=>attach(item.url)}><img alt={item.name} width={66} src={item.url}/></button>)}
            <Button disabled={busy} onClick={()=>settings.store.packs=packs.filter((_,n)=>n!==i)}>Remove pack</Button></div>)}</>;
}

export default definePlugin({
    name: "MoreStickers",
    description: "Import local image packs and choose a sticker to attach through Discord’s upload preview.",
    authors: [{ name: "Leko and Arjix", id: 0n }, { name: "HexCord", id: 0n }],
    tags: ["Media"],
    settings,settingsAboutComponent:()=>isPluginEnabled("MoreStickers")?<Panel/>:<p>Enable the plugin to use these controls.</p>,
    toolboxActions:{"Sticker packs":()=>openModal(props=><Modal {...props} title="Sticker packs"><Panel/></Modal>,{modalKey:key})},
    stop(){closeModal(key);}
});
