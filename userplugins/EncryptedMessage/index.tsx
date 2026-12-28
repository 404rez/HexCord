// SPDX-License-Identifier: GPL-3.0-or-later
// Adapted for HexCord from nightcord · src/nightcordplugins/encryptedMessage/index.tsx by Nightcord.
// Copyright (c) 2024–2026 Vendicated and contributors.
import definePlugin from "@utils/types";
import { Button } from "@components/Button";
import { Modal, openModal, closeModal, useState, TextInput, showToast, Menu } from "@webpack/common";
import { insertTextIntoChatInputBox } from "@utils/discord";
import { SelectedChannelStore } from "@webpack/common";
const utf8=new TextEncoder();
const additionalData=utf8.encode("Securecord:v2");
export async function convert(text:string,password:string){
    if(password.length<12||password.length>128||!text||text.length>2000) throw Error();
    const decrypt=text.startsWith("SC:");
    const bytes=decrypt?Uint8Array.from(atob(text.slice(3,-3).replace(/-/g,"+").replace(/_/g,"/")),c=>c.charCodeAt(0)):utf8.encode(text);
    if(decrypt?(!text.endsWith(":SC")||bytes.length<66||bytes[0]!==2):bytes.length>1400) throw Error();
    const iterations=decrypt?new DataView(bytes.buffer).getUint32(1):600000;
    if(![100000,200000,310000,600000].includes(iterations))throw Error();
    const salt=decrypt?bytes.slice(5,37):crypto.getRandomValues(new Uint8Array(32));
    const iv=decrypt?bytes.slice(37,49):crypto.getRandomValues(new Uint8Array(12));
    const material=await crypto.subtle.importKey("raw",utf8.encode(password),"PBKDF2",false,["deriveKey"]);
    const key=await crypto.subtle.deriveKey({name:"PBKDF2",salt,iterations,hash:"SHA-256"},material,{name:"AES-GCM",length:256},false,["encrypt","decrypt"]);
    const options={name:"AES-GCM",iv,additionalData};
    if(decrypt)return new TextDecoder().decode(await crypto.subtle.decrypt(options,key,bytes.slice(49)));
    const payload=new Uint8Array(await crypto.subtle.encrypt(options,key,bytes));
    const header=new Uint8Array(5);
    header[0]=2;
    new DataView(header.buffer).setUint32(1,iterations);
    return "SC:"+btoa(String.fromCharCode(...header,...salt,...iv,...payload))+":SC";
}
function Panel({initial}:{initial:string}){
    const [password,set]=useState("");
    const [text,type]=useState(initial);
    const [output,result]=useState("");
    const [busy,wait]=useState(false);
    const [channel]=useState(()=>SelectedChannelStore.getChannelId());
    const decrypt=text.startsWith("SC:");
    return <><p>Use a separate shared passphrase of 12–128 characters. SC v2 is compatible with Nightcord. Sender identity is not verified.</p>
        <textarea disabled={busy} value={text} onChange={e=>{result("");type(e.currentTarget.value);}} aria-label="Message or SC envelope" maxLength={2000} rows={5} style={{width:"100%"}}/>
        <TextInput type="password" disabled={busy} value={password} onChange={set} placeholder="Shared passphrase" aria-label="Shared passphrase"/>
        <Button disabled={busy||!text||password.length<12} onClick={async()=>{
            wait(true);set("");result("");
            try{result(await convert(text,password));}
            catch{if(enabled)showToast({text:"Check the message, passphrase or SC format.",variant:"critical"});}
            finally{wait(false);}
        }}>{decrypt?"Open SC envelope":"Encrypt"}</Button>
        {output&&<><pre style={{whiteSpace:"pre-wrap",overflowWrap:"anywhere",userSelect:"text"}}>{output}</pre>
            {!decrypt&&<Button onClick={()=>{
                if(!enabled||!channel||SelectedChannelStore.getChannelId()!==channel)return showToast({text:"Return to the original channel first."});
                insertTextIntoChatInputBox(output);close();
            }}>Insert ciphertext into draft</Button>}
            <Button onClick={()=>{result("");type("");}}>Clear</Button></>}</>;
}

const key="hc14-encryptedmessage";
let enabled=false;
function close(){closeModal(key);}
function open(initial=""){
    if(!enabled) return;
    openModal(props=><Modal {...props} title="EncryptedMessage" size="md"><Panel initial={initial}/></Modal>,{modalKey:key});
}
export default definePlugin({
    name:"EncryptedMessage",
    description:"Compose and open Nightcord SC version 2 envelopes for cross-client conversations using a shared passphrase.",
    authors:[{name:"Nightcord",id:0n},{name:"HexCord",id:0n}],
    tags:["Chat", "Privacy"],
    start(){enabled=true;},
    stop(){enabled=false;close();},
    flux:{LOGOUT:close},
    toolboxActions:{"EncryptedMessage":()=>open()},
    settingsAboutComponent:()=> <Button disabled={!enabled} onClick={()=>open()}>Open EncryptedMessage</Button>,
    contextMenus:{message(children,{message}) {
        if(message.content?.startsWith("SC:")) children.push(<Menu.MenuItem id={key} label="Open Nightcord SC message" action={()=>open(message.content)}/>);
    }}
});
