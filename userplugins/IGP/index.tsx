// SPDX-License-Identifier: GPL-3.0-or-later
// Adapted for HexCord from TestCord · src/testcordplugins/IGP/index.tsx by irritably.
// Copyright (c) 2024–2026 Vendicated and contributors.
import definePlugin from "@utils/types";
import { Button } from "@components/Button";
import { Modal, closeModal, openModal, showToast, useState, useEffect, TextInput, Menu } from "@webpack/common";
let enabled=false;
const key="hc15-IGP";
import type { PluginNative } from "@utils/types";
const client=()=>VencordNative.pluginHelpers?.IGP as PluginNative<typeof import("./native")>|undefined;
import { copyWithToast } from "@utils/discord";
function Panel({initial}:{initial:string}){
    const [text,type]=useState(initial);
    const [fingerprint,set]=useState("");
    const [output,result]=useState("");
    const [busy,wait]=useState(false);
    useEffect(()=>()=>{void client()?.cancel().catch(()=>showToast({text:"Close the GnuPG operation manually."}));},[]);
    const decrypt=text.trim().startsWith("-----BEGIN PGP MESSAGE-----");
    async function convert(){
        if(busy||!enabled)return;
        wait(true);result("");
        try{result(await client()!.convert(text.trim(),decrypt?"":fingerprint.trim()));}
        catch{if(enabled)showToast({text:"GnuPG failed or cancelled. Check installation, key trust and message format."});}
        finally{wait(false);}
    }
    return <><p>Use your installed GnuPG keyring. Verify recipient fingerprints separately. Decryption displays plaintext in Discord without verifying sender identity.</p>
        {!decrypt&&<TextInput value={fingerprint} disabled={busy} onChange={v=>{set(v);result("");}} placeholder="Full trusted recipient fingerprint" aria-label="Recipient fingerprint"/>}
        <textarea disabled={busy} value={text} onChange={e=>{type(e.currentTarget.value);result("");}} rows={5} maxLength={16000} aria-label="Plaintext or armored message" style={{width:"100%"}}/>
        <Button disabled={!text.trim()||busy||!decrypt&&!/^[a-f0-9]{40}$/i.test(fingerprint.trim())} onClick={convert}>{decrypt?"Review decryption":"Review encryption"}</Button>
        {output&&<><pre style={{whiteSpace:"pre-wrap",overflowWrap:"anywhere",userSelect:"text"}}>{output}</pre>
            {!decrypt&&<Button onClick={()=>copyWithToast(output)}>Copy armored message</Button>}
            <Button onClick={()=>result("")}>Clear result</Button></>}</>;
}
function close(){
    closeModal(key);
    void client()?.cancel().catch(()=>showToast({text:"Close the external operation manually."}));
}
function open(initial=""){
    if(!enabled)return;
    if(!client())return showToast({text:"Desktop client required."});
    openModal(props=><Modal {...props} title="IGP" size="md"><Panel initial={initial}/></Modal>,{modalKey:key});
}
export default definePlugin({
    name: "IGP",
    description: "Encrypt and open armored OpenPGP text with an existing Windows GnuPG keyring. Confirm each operation locally.",
    authors: [{name:"irritably",id:0n},{name:"HexCord",id:0n}],
    tags: ["Privacy","Chat"],
    start(){enabled=true;},
    stop(){enabled=false;close();},
    flux:{LOGOUT:close},
    toolboxActions:{"IGP":()=>open()},
    settingsAboutComponent:()=> <Button disabled={!enabled} onClick={()=>open()}>Open IGP</Button>,
    contextMenus:{message(children,{message}){
        if(message.content?.trim().startsWith("-----BEGIN PGP MESSAGE-----"))children.push(<Menu.MenuItem id={key} label="Open OpenPGP message" action={()=>open(message.content)}/>);
    }}
});
