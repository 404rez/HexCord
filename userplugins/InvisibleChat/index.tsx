// SPDX-License-Identifier: GPL-3.0-or-later
// Adapted for HexCord from Argon · src/equicordplugins/invisibleChat.desktop/index.tsx by SammCheese.
// Copyright (c) 2024–2026 Vendicated and contributors.
import definePlugin from "@utils/types";
import { Button } from "@components/Button";
import { Modal, closeModal, openModal, showToast, useState, TextInput, Menu, SelectedChannelStore } from "@webpack/common";
let enabled=false;
const key="hc15-InvisibleChat";
import { convert } from "../EncryptedMessage";
import { insertTextIntoChatInputBox } from "@utils/discord";
const marker="\u2063\u2063";
const chars=["\u200B","\u200C","\u2060","\u2062"];
export async function hide(cover:string,text:string,password:string){
    if(!cover.trim()||cover.includes(marker)||!text.trim()||text.length>400)throw Error();
    const encrypted=await convert("HC15:"+text,password);
    const hidden=Array.from(atob(encrypted.slice(3,-3)),ch=>{
        const byte=ch.charCodeAt(0);
        return chars[byte>>6]+chars[(byte>>4)&3]+chars[(byte>>2)&3]+chars[byte&3];
    }).join("");
    const [first,...rest]=Array.from(cover.trim());
    const message=first+marker+hidden+marker+rest.join("");
    if(message.length>2000)throw Error();
    return message;
}
export async function reveal(message:string,password:string){
    const parts=message.split(marker);
    if(parts.length!==3||message.length>2000||parts[1].length%4)throw Error();
    let raw="";
    for(let i=0;i<parts[1].length;i+=4){
        let byte=0;
        for(const c of parts[1].slice(i,i+4)){
            const value=chars.indexOf(c);
            if(value<0)throw Error();
            byte=byte*4+value;
        }
        raw+=String.fromCharCode(byte);
    }
    const result=await convert("SC:"+btoa(raw)+":SC",password);
    if(!result.startsWith("HC15:"))throw Error();
    return result.slice(5);
}
function Panel({initial}:{initial:string}){
    const [text,type]=useState(initial);
    const [cover,write]=useState("");
    const [pass,set]=useState("");
    const [output,result]=useState("");
    const [busy,wait]=useState(false);
    const [channel]=useState(()=>SelectedChannelStore.getChannelId());
    const decrypt=text.includes(marker);
    return <><p>Only works with HexCord's SC format. Editing or filtering invisible characters can destroy the note. Sender identity is not verified.</p>
        {!decrypt&&<TextInput value={cover} disabled={busy} placeholder="Cover text" aria-label="Cover text" onChange={v=>{write(v);result("");}}/>}
        <textarea disabled={busy} rows={4} maxLength={2000} aria-label="Note or received message" value={text} onChange={e=>{type(e.currentTarget.value);result("");}} style={{width:"100%"}}/>
        <TextInput value={pass} disabled={busy} onChange={set} type="password" aria-label="Passphrase" placeholder="12–128 character passphrase"/>
        <Button disabled={busy||pass.length<12||!text||(!decrypt&&!cover)} onClick={async()=>{
            wait(true);set("");result("");
            try{result(await (decrypt?reveal(text,pass):hide(cover,text,pass)));}
            catch{showToast({text:"Check passphrase, format or message length."});}
            finally{wait(false);}
        }}>{decrypt?"Reveal note":"Prepare hidden note"}</Button>
        {output&&(decrypt?<pre style={{whiteSpace:"pre-wrap",overflowWrap:"anywhere"}}>{output}</pre>:
            <Button onClick={()=>{
                if(!enabled||!channel||channel!==SelectedChannelStore.getChannelId())return;
                insertTextIntoChatInputBox(output);close();
            }}>Insert into draft ({output.length}/2000)</Button>)}</>;
}
function close(){
    closeModal(key);
    return;
}
function open(initial=""){
    if(!enabled)return;
    initial=initial.trim();
    openModal(props=><Modal {...props} title="InvisibleChat" size="md"><Panel initial={initial}/></Modal>,{modalKey:key});
}
export default definePlugin({
    name: "InvisibleChat",
    description: "Hide and reveal a short encrypted note in cover text using HexCord's zero-width SC format.",
    authors: [{name:"SammCheese",id:0n},{name:"HexCord",id:0n}],
    tags: ["Privacy","Chat"],
    start(){enabled=true;},
    stop(){enabled=false;close();},
    flux:{LOGOUT:close},
    toolboxActions:{"InvisibleChat":()=>open()},
    settingsAboutComponent:()=> <Button disabled={!enabled} onClick={()=>open()}>Open InvisibleChat</Button>,
    contextMenus:{message(children,{message}){
        if(message.content?.includes(marker))children.push(<Menu.MenuItem id={key} label="Reveal HexCord note" action={()=>open(message.content)}/>);
    }}
});
