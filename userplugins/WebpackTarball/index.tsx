// HexCord adaptation of OpenCord · src/equicordplugins/webpackTarball/index.tsx
/*
 * Vencord, a Discord client mod
 * Copyright (c) 2024 Vendicated and contributors
 * SPDX-License-Identifier: GPL-3.0-or-later
 */
import { isPluginEnabled } from "@api/PluginManager";
import definePlugin from "@utils/types";
import { Button } from "@components/Button";
import { wreq } from "@webpack";
import { saveFile } from "@utils/web";
import { showToast } from "@webpack/common";
export function archive(entries: Record<string,unknown>) {
    const encoder = new TextEncoder();
    const parts: BlobPart[]=[];
    let size=0;
    for(const [id,fn] of Object.entries(entries)) {
        if(typeof fn!=="function" || !/^[a-z0-9_-]{1,70}$/i.test(id)) continue;
        const body=encoder.encode(Function.prototype.toString.call(fn));
        size+=body.length+1024;
        if(size>96*1024*1024) throw Error();
        const header=new Uint8Array(512);
        const write=(offset:number,text:string)=>header.set(encoder.encode(text),offset);
        write(0,"modules/"+id+".js");
        write(100,"0000644"); write(108,"0000000"); write(116,"0000000");
        write(124,body.length.toString(8).padStart(11,"0")); write(136,"00000000000");
        write(148,"        0"); write(257,"ustar\0"+"00");
        write(148,header.reduce((a,b)=>a+b,0).toString(8).padStart(6,"0")+"\0 ");
        parts.push(header,body,new Uint8Array((512-body.length%512)%512));
    }
    parts.push(new Uint8Array(1024));
    return new File(parts,"modules.tar",{type:"application/x-tar"});
}
function Panel() {
    return <><p>For local debugging. This includes third-party source code.</p>
        <Button onClick={()=>{
            try { saveFile(archive(wreq.m)); }
            catch { showToast({ text:"Could not export modules. Archive limit is 96 MiB.", variant:"critical" }); }
        }}>Export loaded factories</Button></>;
}

export default definePlugin({
    name: "WebpackTarball",
    description: "Export loaded module factories to a local TAR without executing or loading additional modules.",
    authors: [{ name: "Kyuuhachi", id: 0n }, { name: "HexCord", id: 0n }],
    tags: ["Developers"],
    settingsAboutComponent:()=>isPluginEnabled("WebpackTarball") ? <Panel/> : <p>Enable the plugin to use these controls.</p>,
});
