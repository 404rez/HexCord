// HexCord adaptation of Endcord · src/plugins/fileUpload/index.tsx
/*
 * Endcord, a Discord client mod
 * Copyright (c) 2024 Vendicated and contributors
 * SPDX-License-Identifier: GPL-3.0-or-later
 */
import definePlugin from "@utils/types";
import { Button } from "@components/Button";
import { isPluginEnabled } from "@api/PluginManager";
import { TextInput, useState, useEffect, useRef } from "@webpack/common";
let active=false;
const pending=new Set<AbortController>();
export function destination(folder:string,name:string){
    const url=new URL(folder);
    if(url.protocol!=="https:"||url.username||url.password||url.search||url.hash||!name||name==="."||name===".."||/[\\\/]/.test(name)) throw Error();
    url.pathname=url.pathname.replace(/\/?$/,"/")+encodeURIComponent(name);
    return url.href;
}
function Panel(){
    const [file,pick]=useState<File>();
    const [folder,set]=useState("");
    const [user,login]=useState("");
    const [password,secret]=useState("");
    const [result,report]=useState("");
    const [busy,working]=useState(false);
    const controller=useRef<AbortController | null>(null);
    useEffect(()=>()=>controller.current?.abort(),[]);
    async function send(){
        if(!active||!file||busy) return;
        const request=new AbortController();
        try{
            const url=destination(folder,file.name);
            controller.current=request;
            pending.add(request);
            working(true);
            const origin=new URL(url).origin;
            if(!IS_WEB && !await VencordNative.csp.isDomainAllowed(origin,["connect-src"])){
                if(request.signal.aborted) return;
                const result=await VencordNative.csp.requestAddOverride(origin,["connect-src"],"FileUpload");
                return report(result==="ok"?"Restart Discord before uploading.":"Server permission not granted.");
            }
            if(request.signal.aborted) return;
            if(!confirm("Upload "+file.name+" ("+file.size+" bytes) to "+url+"?"))return;
            report("Uploading…");
            const headers=new Headers({"If-None-Match":"*"});
            if(user&&password) headers.set("Authorization","Basic "+btoa(user+":"+password));
            secret("");
            const response=await fetch(url,{method:"PUT",body:file,redirect:"error",credentials:"omit",headers,
                referrerPolicy:"no-referrer",signal:AbortSignal.any([request.signal,AbortSignal.timeout(120000)])});
            report(response.ok?url:"Upload refused. HTTP "+response.status);
        }catch{report("Upload failed. Check HTTPS folder, permissions and CORS.");}
        finally{pending.delete(request);working(false);}
    }
    return <><p>Use a trusted server and a separate app password. This sends the file directly to that server.</p>
        <TextInput value={folder} onChange={set} placeholder="https://example.org/files/" aria-label="WebDAV folder"/>
        <TextInput value={user} onChange={login} placeholder="Optional username" aria-label="WebDAV username"/>
        <TextInput type="password" value={password} onChange={secret} placeholder="App password" aria-label="WebDAV app password"/>
        <input type="file" aria-label="Choose upload" disabled={busy} onChange={e=>pick(e.currentTarget.files?.[0])}/>
        <Button disabled={!file||!folder||busy||!!user!==!!password} onClick={send}>Review upload</Button>
        <p role="status" style={{overflowWrap:"anywhere",userSelect:"text"}}>{result}</p></>;
}

export default definePlugin({
    name: "FileUpload",
    description: "Upload a chosen file to your own HTTPS WebDAV folder without overwriting existing files. Requires browser PUT and CORS support.",
    authors: [{ name: "rootpoi and ewlLe", id: 0n }, { name: "HexCord", id: 0n }],
    tags: ["Utility"],
    start(){active=true;},stop(){active=false;for(const req of pending) req.abort();pending.clear();},
    settingsAboutComponent: () => isPluginEnabled("FileUpload") ? <Panel/> : <p>Enable FileUpload to use these controls.</p>
});
