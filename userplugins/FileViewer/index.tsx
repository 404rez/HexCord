// HexCord adaptation of OpenCord · src/testcordplugins/FilePreview/index.tsx
/*
 * Vencord, a Discord client mod
 * Copyright (c) 2025 Vendicated and contributors
 * SPDX-License-Identifier: GPL-3.0-or-later
 */
import definePlugin from "@utils/types";
import { preview, type PreviewProps } from "../../prismdock/files11";
import { useMemo, useState, TextInput } from "@webpack/common";
import { unzipSync } from "fflate";
export function extract(data: Uint8Array) {
    let budget = 2_000_000;
    const files = unzipSync(data,{ filter(f) {
        if (!/^(word\/document|ppt\/slides\/slide\d{1,3}|content)\.xml$/.test(f.name)) return false;
        budget -= f.originalSize;
        if (budget < 0 || !f.originalSize) throw Error();
        return true;
    } });
    let remaining=80000;
    return Object.keys(files).sort((a,b)=>a.localeCompare(b,"en",{numeric:true})).map(name=>{
        if(!remaining) return "";
        const text = new TextDecoder().decode(files[name]);
        if (/<!DOCTYPE|<!ENTITY/i.test(text)) throw Error();
        const doc = new DOMParser().parseFromString(text,"application/xml");
        if(doc.querySelector("parsererror")) throw Error();
        const lines:string[]=[];
        for(const p of doc.getElementsByTagNameNS("*","p")){
            const line=(p.textContent ?? "").slice(0,remaining);
            lines.push(line);
            remaining=Math.max(0,remaining-line.length-1);
            if(!remaining) break;
        }
        return lines.join("\n");
    }).join("\n\n").slice(0,80000);
}
function View({ data }:PreviewProps) {
    const text = useMemo(()=>{ try { return extract(data); } catch { return ""; } },[data]);
    const [query, search] = useState("");
    if (!text) return <p>Cannot display protected, oversized or empty documents.</p>;
    return <><TextInput value={query} onChange={search} aria-label="Filter document paragraphs"/>
        <pre style={{ maxHeight:350, overflow:"auto", whiteSpace:"pre-wrap" }}>{text.split("\n").filter(t=>t.toLowerCase().includes(query.toLowerCase())).join("\n")}</pre></>;
}

export default definePlugin({
    name: "FileViewer",
    description: "Preview text in Word, PowerPoint or OpenDocument attachments locally without sending files to a viewer.",
    authors: [{ name: "AGreenPig", id: 0n }, { name: "HexCord", id: 0n }],
    tags: ["Media"],
    dependencies:["MessageAccessoriesAPI"],
    ...preview("Read text", /\.(docx|pptx|odt|odp)$/i, 8*1024*1024, View)
});
