// HexCord adaptation of Esharq · src/esharqplugins/gifConvertor/index.tsx
/*
 * Vencord, a Discord client mod
 * Copyright (c) 2026 Vendicated and contributors
 * SPDX-License-Identifier: GPL-3.0-or-later
 */
import { isPluginEnabled } from "@api/PluginManager";
import definePlugin from "@utils/types";
import { Button } from "@components/Button";
import { encoder } from "../../prismdock/gif12";
import { saveFile } from "@utils/web";
import { useState, useRef, useEffect } from "@webpack/common";
function Panel() {
    const ref=useRef<HTMLVideoElement>(null);
    const [seconds,trim]=useState(3);
    const [fps,rate]=useState(10);
    const [error,warn]=useState("");
    const [busy,wait]=useState(false);
    const [file,select]=useState<File>();
    const [url,set]=useState("");
    useEffect(()=>{
        if(!file) return;
        const href=URL.createObjectURL(file);set(href);
        return ()=>URL.revokeObjectURL(href);
    },[file]);
    async function run(){
        const video=ref.current;
        if(!video || !Number.isFinite(video.duration)) return;
        video.pause();wait(true);warn("");
        const start=video.currentTime;
        try {
            const out=encoder(video.videoWidth,video.videoHeight,"");
            const count=Math.ceil(Math.min(seconds,video.duration-start)*fps);
            if(count<=0) throw Error();
            for(let i=0;i<count;i++){
                if(video!==ref.current) return;
                await new Promise<void>((resolve,reject)=>{
                    const timer=setTimeout(()=>{video.onseeked=null;reject(Error());},3000);
                    video.onseeked=()=>{clearTimeout(timer);video.onseeked=null;resolve();};
                    video.currentTime=start+i/fps;
                });
                out.frame(video,1000/fps);
            }
            if(video===ref.current) saveFile(out.finish());
        } catch { warn("Could not read this segment. Choose a start point before the end."); }
        finally {wait(false); if(video===ref.current) video.currentTime=start;}
    }
    return <><input type="file" aria-label="Choose local video" accept="video/mp4,video/webm" disabled={busy} onChange={e=>select(e.target.files?.[0])}/>
        {url && <video src={url} muted ref={ref} controls={!busy} style={{width:"100%",maxHeight:240}}/>}
        <p>Seek to your start frame.</p>
        <label>{seconds} seconds<input type="range" min={1} max={5} value={seconds} onChange={e=>trim(+e.target.value)}/></label>
        <label>{fps} fps<input type="range" min={4} max={15} value={fps} onChange={e=>rate(+e.target.value)}/></label>
        <Button disabled={busy || !url} onClick={run}>{busy?"Encoding…":"Save GIF"}</Button><p role="alert">{error}</p></>;
}

export default definePlugin({
    name: "GifConvertor",
    description: "Convert a local video segment into a silent GIF with adjustable trim and frame rate.",
    authors: [{ name: "Unknown", id: 0n }, { name: "HexCord", id: 0n }],
    tags: ["Media"],
    settingsAboutComponent:()=>isPluginEnabled("GifConvertor") ? <Panel/> : <p>Enable the plugin to use these controls.</p>,
});
