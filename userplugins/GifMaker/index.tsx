// HexCord adaptation of OpenCord · src/equicordplugins/gifMaker/index.tsx
/*
 * Vencord, a Discord client mod
 * Copyright (c) 2025 Vendicated and contributors
 * SPDX-License-Identifier: GPL-3.0-or-later
 */
import definePlugin from "@utils/types";
import { Button } from "@components/Button";
import { preview, type PreviewProps } from "../../prismdock/files11";
import { encoder } from "../../prismdock/gif12";
import { saveFile } from "@utils/web";
import { TextInput, useEffect, useRef, useState } from "@webpack/common";
interface Decoder {
    tracks:{ready:Promise<void>;selectedTrack:{frameCount:number}};
    decode(o:{frameIndex:number}):Promise<{image:VideoFrame}>;
    close():void;
}
declare const ImageDecoder:new (opts:{type:string;data:Uint8Array})=>Decoder;
function View({data,file}:PreviewProps) {
    const [caption,set]=useState("");
    const [status,notify]=useState("");
    const [busy,wait]=useState(false);
    const active=useRef<Decoder|undefined>(undefined);
    useEffect(()=>()=>{active.current?.close();active.current=undefined;},[]);
    async function convert() {
        wait(true);
        let decoder:Decoder|undefined;
        try {
            const ext=file.filename.split(".").pop()!.toLowerCase();
            decoder=active.current=new ImageDecoder({type:"image/"+(ext==="jpg"?"jpeg":ext),data});
            await decoder.tracks.ready;
            const count=Math.min(90,decoder.tracks.selectedTrack.frameCount);
            let out:ReturnType<typeof encoder>|undefined;
            for(let i=0;i<count && active.current===decoder;i++) {
                const {image}=await decoder.decode({frameIndex:i});
                try {
                    out ??= encoder(image.displayWidth,image.displayHeight,caption);
                    out.frame(image,Math.max(20,(image.duration || 100000)/1000));
                } finally {image.close();}
                notify("Frame "+(i+1)+" of "+count);
                await new Promise(resolve=>setTimeout(resolve,0));
            }
            if(active.current===decoder && out) saveFile(out.finish());
        } catch { notify("Image decoding unavailable or invalid file."); }
        finally { if(active.current===decoder) decoder?.close(); active.current=undefined;wait(false); }
    }
    return <><TextInput aria-label="Caption" value={caption} onChange={set} placeholder="Optional top caption"/>
        <Button disabled={busy} onClick={convert}>Save GIF · first 90 frames</Button><p role="status">{status}</p></>;
}

export default definePlugin({
    name: "GifMaker",
    description: "Caption an attached GIF or still image and save a looping GIF at up to 360 pixels.",
    authors: [{ name: "Leon135 and benjii", id: 0n }, { name: "HexCord", id: 0n }],
    tags: ["Media"],
    dependencies:["MessageAccessoriesAPI"],
    ...preview("Make GIF", /\.(gif|png|jpe?g|webp)$/i, 8*1024*1024, View)
});
