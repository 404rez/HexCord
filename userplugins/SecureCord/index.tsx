// HexCord adaptation of OpenCord · src/testcordplugins/Securecord/index.tsx
/*
 * Vencord, a Discord client mod
 * Copyright (c) 2024 Vendicated and contributors
 * SPDX-License-Identifier: GPL-3.0-or-later
 */
import { isPluginEnabled } from "@api/PluginManager";
import definePlugin from "@utils/types";
import { Button } from "@components/Button";
import { copyWithToast } from "@utils/discord";
import { Menu, Modal, closeModal, openModal, TextInput, useState } from "@webpack/common";
const key="hc-envelope";
const prefix="hc1.";
async function derive(secret:string,salt:Uint8Array<ArrayBuffer>) {
    if(secret.length<12) throw Error();
    const material=await crypto.subtle.importKey("raw",new TextEncoder().encode(secret),"PBKDF2",false,["deriveKey"]);
    return crypto.subtle.deriveKey({name:"PBKDF2",salt,iterations:600000,hash:"SHA-256"},material,
        {name:"AES-GCM",length:256},false,["encrypt","decrypt"]);
}
export async function seal(secret:string,text:string) {
    const bytes=new TextEncoder().encode(text);
    if(!bytes.length || bytes.length>1400) throw Error();
    const salt=crypto.getRandomValues(new Uint8Array(16));
    const iv=crypto.getRandomValues(new Uint8Array(12));
    const body=await crypto.subtle.encrypt({name:"AES-GCM",iv},await derive(secret,salt),bytes);
    return prefix+btoa(String.fromCharCode(...salt,...iv,...new Uint8Array(body)));
}
export async function read(secret:string,text:string) {
    if(!text.startsWith(prefix) || text.length>2000) throw Error();
    const bytes=Uint8Array.from(atob(text.slice(prefix.length)),s=>s.charCodeAt(0));
    if(bytes.length<45) throw Error();
    const plain=await crypto.subtle.decrypt({name:"AES-GCM",iv:bytes.slice(16,28)},await derive(secret,bytes.slice(0,16)),bytes.slice(28));
    return new TextDecoder().decode(plain);
}
function Panel({ envelope="" }:{envelope?:string}) {
    const [password,update]=useState("");
    const [input,type]=useState(envelope);
    const [result,set]=useState("");
    const [busy,wait]=useState(false);
    const [error,warn]=useState("");
    const decrypt=input.startsWith(prefix);
    async function run() {
        wait(true); warn(""); set("");
        try { set(await (decrypt?read:seal)(password,input)); }
        catch { warn("Check the passphrase, message length or envelope."); }
        finally { wait(false); update(""); }
    }
    return <><p>Both readers need HexCord hc1. Exchange a unique passphrase separately. This does not verify sender identity.</p>
        <TextInput disabled={busy} type="password" aria-label="Passphrase" placeholder="12 or more characters" value={password} onChange={update}/>
        <textarea disabled={busy} aria-label="Message or hc1 envelope" value={input} maxLength={2000}
            onChange={e=>{type(e.target.value); set("");}} style={{width:"100%"}}/>
        <Button disabled={busy || password.length<12 || !input} onClick={run}>{decrypt?"Decrypt":"Encrypt"}</Button>
        {error && <p role="alert">{error}</p>}
        {result && <><pre style={{whiteSpace:"pre-wrap",overflowWrap:"anywhere"}}>{result}</pre>
            <Button onClick={()=>set("")}>Clear result</Button>
            {!decrypt && <Button onClick={()=>copyWithToast(result)}>Copy envelope</Button>}</>}</>;
}
let active=false;
function open(envelope="") {
    if(!active) return;
    openModal(props=><Modal {...props} title="SecureCord"><Panel envelope={envelope}/></Modal>,{modalKey:key});
}

export default definePlugin({
    name: "SecureCord",
    description: "Encrypt a short message locally for copying, or open a HexCord envelope using a shared passphrase.",
    authors: [{ name: "irritably and nnenaza", id: 0n }, { name: "HexCord", id: 0n }],
    tags: ["Privacy"],
    toolboxActions: { "Encrypt or decrypt":()=>open() },
    settingsAboutComponent:()=> !isPluginEnabled("SecureCord") ? <p>Enable the plugin to use these controls.</p> : <Button onClick={()=>open()}>Open SecureCord</Button>,
    contextMenus: { message(children,{message}) {
        if (message.content?.startsWith(prefix)) children.push(<Menu.MenuItem id={key} label="Open encrypted message" action={()=>open(message.content)}/>);
    } },
    start(){active=true;},stop(){active=false;closeModal(key);}
});
