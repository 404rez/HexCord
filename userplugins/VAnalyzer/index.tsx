// HexCord adaptation of OpenCord · src/testcordplugins/vAnalyzer-main/index.tsx
/*
 * Vencord, a Discord client mod
 * Copyright (c) 2025 Vendicated and contributors
 * SPDX-License-Identifier: GPL-3.0-or-later
 */
import definePlugin from "@utils/types";
import { Button } from "@components/Button";
import { preview, type PreviewProps } from "../../prismdock/files11";
import { copyWithToast } from "@utils/discord";
import { useState,useEffect } from "@webpack/common";
export async function digest(data:PreviewProps["data"]){
    return Array.from(new Uint8Array(await crypto.subtle.digest("SHA-256",data)),b=>b.toString(16).padStart(2,"0")).join("");
}
function View({ data,file }:PreviewProps){
    const [hash,set]=useState("");
    const [error,warn]=useState(false);
    useEffect(()=>{let active=true;digest(data).then(s=>{if(active)set(s);}).catch(()=>{if(active)warn(true);});return ()=>{active=false;};},[data]);
    const magic=Array.from(data.subarray(0,8),n=>n.toString(16).padStart(2,"0")).join(" ");
    return <><p>{file.size} bytes · Header {magic}</p>
        {magic.startsWith("4d 5a") && <p role="alert">Windows executable header</p>}
        {hash ? <><p style={{overflowWrap:"anywhere"}}>{hash}</p>
            <Button onClick={()=>copyWithToast(hash)}>Copy SHA-256</Button>
            <a href={"https://www.virustotal.com/gui/file/"+hash} rel="noreferrer noopener" target="_blank">Share hash with VirusTotal</a></>
            : <p>{error?"Digest unavailable":"Calculating…"}</p>}</>;
}

export default definePlugin({
    name: "VAnalyzer",
    description: "Inspect attachment fingerprints locally and open a VirusTotal lookup by SHA-256 without uploading the file.",
    authors: [{ name: "nay-cat", id: 0n }, { name: "HexCord", id: 0n }],
    tags: ["Privacy"],
    dependencies:["MessageAccessoriesAPI"],
    ...preview("Inspect file", /./, 16*1024*1024,View)
});
