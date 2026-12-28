// SPDX-License-Identifier: GPL-3.0-or-later
// Adapted for HexCord from Illegalcord · src/illegalcordplugins/SecureZipper/index.tsx by irritably.
// Copyright (c) 2024–2026 Vendicated and contributors.
import definePlugin from "@utils/types";
import { Button } from "@components/Button";
import { Modal, closeModal, openModal, showToast, useState, TextInput, SelectedChannelStore } from "@webpack/common";
let enabled=false;
const key="hc15-SecureZipper";
import type { PluginNative } from "@utils/types";
const client=()=>VencordNative.pluginHelpers?.SecureZipper as PluginNative<typeof import("./native")>|undefined;
import { ChannelStore, DraftType, UploadHandler, useEffect, useRef } from "@webpack/common";
function Panel({initial}:{initial:string}){
    const [password,set]=useState(initial);
    const [file,pick]=useState<File>();
    const [busy,wait]=useState(false);
    const [channel]=useState(()=>SelectedChannelStore.getChannelId());
    const mounted=useRef(false);
    useEffect(()=>{
        mounted.current=true;
        return ()=>{mounted.current=false;void client()?.cancel().catch(()=>showToast({text:"Archive cleanup unavailable."}));};
    },[]);
    async function create(){
        if(!enabled||busy||!file||!channel||channel!==SelectedChannelStore.getChannelId())return;
        if(!file.size||file.size>8*1024*1024)return showToast({text:"Select a nonempty file up to 8 MiB."});
        wait(true);set("");
        try{
            const bytes=new Uint8Array(await file.arrayBuffer());
            if(!mounted.current)return;
            const data=await client()!.pack(file.name,bytes,password);
            if(!enabled||!mounted.current||channel!==SelectedChannelStore.getChannelId())return;
            const result=new File([Uint8Array.from(atob(data),c=>c.charCodeAt(0))],"protected.7z",{type:"application/x-7z-compressed"});
            const target=ChannelStore.getChannel(channel);
            if(!target)throw Error();
            UploadHandler.promptToUpload([result],target,DraftType.ChannelMessage);
            close();
        }catch{if(!!mounted.current)showToast({text:"Could not create archive. Check 7-Zip and file name."});}
        finally{wait(false);}
    }
    return <><p>Choose one file up to 8 MiB. A temporary plaintext copy is removed after packing. Share the password separately.</p>
        <input disabled={busy} type="file" aria-label="File to protect" onChange={e=>pick(e.currentTarget.files?.[0])}/>
        <TextInput disabled={busy} type="password" aria-label="Archive password" placeholder="12–128 printable ASCII characters" value={password} onChange={set}/>
        <Button disabled={!file||busy||!/^[!-~]{12,128}$/.test(password)} onClick={create}>Review encrypted attachment</Button></>;
}
function close(){
    closeModal(key);
    void client()?.cancel().catch(()=>showToast({text:"Close the external operation manually."}));
}
function open(initial=""){
    if(!enabled)return;
    if(!client())return showToast({text:"Desktop client required."});
    openModal(props=><Modal {...props} title="SecureZipper" size="md"><Panel initial={initial}/></Modal>,{modalKey:key});
}
export default definePlugin({
    name: "SecureZipper",
    description: "Create a password-protected 7z archive for manual attachment using installed Windows 7-Zip.",
    authors: [{name:"irritably",id:0n},{name:"HexCord",id:0n}],
    tags: ["Privacy","Chat"],
    start(){enabled=true;},
    stop(){enabled=false;close();},
    flux:{LOGOUT:close},
    toolboxActions:{"SecureZipper":()=>open()},
    settingsAboutComponent:()=> <Button disabled={!enabled} onClick={()=>open()}>Open SecureZipper</Button>,

});
