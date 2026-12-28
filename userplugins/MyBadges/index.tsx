/*
 * Vencord, a Discord client mod
 * Copyright (c) 2026 Vendicated and contributors
 * SPDX-License-Identifier: GPL-3.0-or-later
 */
// HexCord adaptation of Esharq MyBadges by LOSTSTR. Local artwork only.
import { addProfileBadge, BadgePosition, ProfileBadge, removeProfileBadge } from "@api/Badges";
import { get, set } from "@api/DataStore";
import { definePluginSettings } from "@api/Settings";
import { Button } from "@components/Button";
import definePlugin, { OptionType } from "@utils/types";
import { TextInput, UserStore, useEffect, useState, useStateFromStores } from "@webpack/common";

type Art = { src:string; name:string; };
const settings=definePluginSettings({
    size:{type:OptionType.NUMBER,min:14,max:32,default:20,description:"Personal image size in pixels"},
    first:{type:OptionType.BOOLEAN,default:false,description:"Place artwork before other badges"}
});
const account=()=>UserStore.getCurrentUser()?.id;
let owner:string|undefined, epoch=0, active=false, ready=false;
let art:Art[]=[];
const listeners=new Set<()=>void>();
function notify(){for(const fn of listeners)fn();}
const storage=(id:string)=>"hc-mybadges:"+id;
export function isArt(row:Art){
    return typeof row?.name==="string" && row.name.length<=60 && typeof row.src==="string" &&
        row.src.length<=32768 && /^data:image\/png;base64,[A-Za-z0-9+/]+=*$/.test(row.src);
}
async function load(){
    const token=++epoch;
    art=[]; ready=false;
    const id=owner=account();
    notify();
    if(!active||!id)return;
    try{
        const data=await get<Art[]>(storage(id));
        if(token!==epoch||id!==account())return;
        art=Array.isArray(data)?data.filter(isArt).slice(0,8):[];
        ready=true;
        notify();
    }catch{if(token===epoch)notify();}
}
function changed(){if(owner!==account())void load();}
async function thumbnail(file:File){
    if(file.size>2097152||!["image/png","image/jpeg","image/webp"].includes(file.type))throw Error("Invalid image");
    const image=await createImageBitmap(file);
    try{
        const canvas=document.createElement("canvas");
        canvas.width=canvas.height=64;
        const ctx=canvas.getContext("2d");
        if(!ctx)throw Error("No canvas");
        const scale=64/Math.max(image.width,image.height);
        const w=image.width*scale,h=image.height*scale;
        ctx.drawImage(image,(64-w)/2,(64-h)/2,w,h);
        return canvas.toDataURL("image/png");
    }finally{image.close();}
}
const badge:ProfileBadge={
    id:"hc-mybadges",key:"MyBadges",description:"Personal artwork",
    get position(){return settings.store.first?BadgePosition.START:BadgePosition.END;},
    shouldShow:({userId})=>active&&userId===owner&&userId===account()&&art.length>0,
    getBadges:()=>art.map(({name,src},i)=>({
        id:"hc-personal-"+i,key:"hc-personal-"+i,description:"Local artwork · "+name,iconSrc:src,
        props:{style:{width:settings.store.size,height:settings.store.size,objectFit:"contain" as const}}
    }))
};
function Manager(){
    const [label,type]=useState("");
    const [busy,lock]=useState(false);
    const [message,status]=useState("");
    const id=owner, token=epoch;
    async function change(file?:File,index?:number){
        if(!active||!ready||!id||id!==account()||busy||token!==epoch)return;
        lock(true);
        try{
            const next=art.slice();
            if(file&&next.length<8)next.push({name:label.trim().slice(0,60)||"My artwork",src:await thumbnail(file)});
            else if(index!==undefined)next.splice(index,1);
            else return;
            if(token!==epoch||id!==account()||!next.every(isArt))return;
            await set(storage(id),next);
            if(token!==epoch||id!==account())return;
            art=next;notify();type("");status("Saved locally. Reopen your profile to refresh.");
        }catch{status("Could not save artwork. Use PNG, JPEG or WebP up to 2 MiB.");}
        finally{lock(false);}
    }
    return <div style={{display:"grid",gap:8}}>
        <p>Personal artwork only. Add up to eight images, visible on your own profile on this device.</p>
        <TextInput aria-label="Artwork label" placeholder="Artwork label" value={label} onChange={type} maxLength={60}/>
        <input aria-label="Add local artwork" type="file" disabled={busy||art.length>=8} accept="image/png,image/jpeg,image/webp" onChange={e=>{
            const file=e.currentTarget.files?.[0];e.currentTarget.value="";
            if(file)void change(file);
        }}/>
        <p role="status">{message}</p>
        {art.map(({name,src},i)=><div key={i} style={{display:"flex",alignItems:"center",gap:8}}>
            <img width={32} height={32} alt="" src={src}/><span>{name}</span>
            <Button disabled={busy} variant="secondary" size="small" onClick={()=>change(undefined,i)}>Remove</Button>
        </div>)}
    </div>;
}
function Panel(){
    const id=useStateFromStores([UserStore],account);
    const [,refresh]=useState(0);
    useEffect(()=>{
        const draw=()=>refresh(n=>n+1);
        listeners.add(draw);
        draw();
        return ()=>{listeners.delete(draw);};
    },[]);
    if(!active||!id)return <p>Enable MyBadges and sign in to manage artwork.</p>;
    return ready&&id===owner?<Manager key={id}/>:<Button onClick={()=>load()}>Reload local artwork</Button>;
}
export default definePlugin({
    name:"MyBadges",
    description:"Add personal image badges from your device to your own profile, with local labels, size and placement.",
    authors:[{name:"LOSTSTR",id:0n},{name:"HexCord",id:0n}],
    tags:["Appearance"],
    settings,dependencies:["BadgeAPI"],settingsAboutComponent:Panel,
    start(){active=true;UserStore.addChangeListener(changed);addProfileBadge(badge);void load();},
    stop(){
        active=false;epoch++;ready=false;art=[];owner=undefined;
        UserStore.removeChangeListener(changed);removeProfileBadge(badge);notify();
    }
});
