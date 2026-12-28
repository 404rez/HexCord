// HexCord adaptation of Endcord · src/plugins/voiceMessageTranscriber.desktop/index.tsx
/*
 * Endcord, a Discord client mod
 * Copyright (c) 2023 Vendicated and contributors
 * SPDX-License-Identifier: GPL-3.0-or-later
 */
import definePlugin from "@utils/types";
import { Button } from "@components/Button";
import { preview, type PreviewProps } from "../../prismdock/files11";
import { useState,useEffect } from "@webpack/common";
export function wav(samples:Float32Array){
    const bytes=new Uint8Array(44+samples.length*2);
    const v=new DataView(bytes.buffer);
    const label=(offset:number,s:string)=>bytes.set(new TextEncoder().encode(s),offset);
    label(0,"RIFF");label(8,"WAVEfmt ");label(36,"data");
    v.setUint32(4,bytes.length-8,true);v.setUint32(16,16,true);
    v.setUint16(20,1,true);v.setUint16(22,1,true);v.setUint32(24,16000,true);
    v.setUint32(28,32000,true);v.setUint16(32,2,true);v.setUint16(34,16,true);
    v.setUint32(40,bytes.length-44,true);
    samples.forEach((f,i)=>v.setInt16(44+2*i,Math.round(Math.max(-1,Math.min(1,f))*32767),true));
    return new Blob([bytes],{type:"audio/wav"});
}
function View({data}:PreviewProps){
    const [job]=useState(()=>new AbortController());
    const [busy,wait]=useState(false);
    const [result,set]=useState("");
    useEffect(()=>()=>job.abort(),[job]);
    async function run(){
        wait(true);
        try{
            const context=new OfflineAudioContext(1,1,16000);
            const audio=await context.decodeAudioData(data.slice().buffer);
            if(audio.duration>120) return set("Choose a clip under two minutes.");
            const form=new FormData();
            form.append("file",wav(audio.getChannelData(0)),"voice.wav");
            form.append("response_format","json");
            const res=await fetch("http://127.0.0.1:8080/inference",{method:"POST",body:form,credentials:"omit",redirect:"error",signal:job.signal});
            if(!res.ok) throw Error();
            const {text}=await res.json();
            if(typeof text!=="string") throw Error();
            set(text.trim() || "No speech detected");
        }catch{set("Could not decode audio or reach the local Whisper server.");}
        finally{wait(false);}
    }
    return <><Button disabled={busy} onClick={run}>Send audio to local Whisper on port 8080</Button><p role="status">{busy?"Transcribing…":result}</p></>;
}

export default definePlugin({
    name: "VoiceMessageTranscriber",
    description: "Transcribe short audio attachments using a local whisper.cpp server on port 8080.",
    authors: [{ name: "rootpoi, kraethis and ewlLe", id: 0n }, { name: "HexCord", id: 0n }],
    tags: ["Media"],
    dependencies:["MessageAccessoriesAPI"],
    ...preview("Transcribe", /\.(ogg|m4a|mp3|wav|webm|opus)$/i, 4*1024*1024,View)
});
