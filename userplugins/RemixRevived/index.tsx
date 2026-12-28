// HexCord adaptation of Argon · src/equicordplugins/remix/index.tsx
/*
 * Vencord, a Discord client mod
 * Copyright (c) 2024 Vendicated and contributors
 * SPDX-License-Identifier: GPL-3.0-or-later
 */
import definePlugin from "@utils/types";
import { Button } from "@components/Button";
import { preview, useBlob, type PreviewProps } from "../../prismdock/files11";
import { useState, useRef } from "@webpack/common";
import { saveFile } from "@utils/web";
function View({ file, data }:PreviewProps) {
    const url = useBlob(data, file.content_type || "image/png");
    const canvas = useRef<HTMLCanvasElement>(null);
    const history = useRef<ImageData[]>([]);
    const [color,setColor] = useState("#ff3668");
    const [width,setWidth] = useState(6);
    return <div>
        {url && <img hidden src={url} alt="" onLoad={({ currentTarget:img })=>{
            const c=canvas.current!;
            const s=Math.min(1,1280/Math.max(img.naturalWidth,img.naturalHeight));
            c.width=Math.max(1,img.naturalWidth*s);
            c.height=Math.max(1,img.naturalHeight*s);
            c.getContext("2d")?.drawImage(img,0,0,c.width,c.height);
        }}/>}
        <canvas ref={canvas} style={{ maxWidth:"100%", maxHeight:420, display:"block", touchAction:"none", cursor:"crosshair" }}
            onPointerDown={e=>{
                const c=e.currentTarget, ctx=c.getContext("2d")!;
                c.setPointerCapture(e.pointerId);
                history.current.push(ctx.getImageData(0,0,c.width,c.height));
                if (history.current.length>5) history.current.shift();
                ctx.strokeStyle=color;
                ctx.lineCap="round";
                ctx.lineWidth=width;
                ctx.beginPath();
                ctx.moveTo(e.nativeEvent.offsetX*c.width/c.clientWidth,e.nativeEvent.offsetY*c.height/c.clientHeight);
            }}
            onPointerMove={e=>{
                const c=e.currentTarget;
                if (!c.hasPointerCapture(e.pointerId)) return;
                const ctx=c.getContext("2d")!;
                ctx.lineTo(e.nativeEvent.offsetX*c.width/c.clientWidth,e.nativeEvent.offsetY*c.height/c.clientHeight);
                ctx.stroke();
            }}/>
        <input type="color" aria-label="Pen color" value={color} onChange={e=>setColor(e.target.value)}/>
        <input type="range" aria-label="Pen size" min="1" max="60" value={width} onChange={e=>setWidth(+e.target.value)}/>
        <Button onClick={()=>{ const old=history.current.pop(); if(old) canvas.current?.getContext("2d")?.putImageData(old,0,0); }}>Undo</Button>
        <Button onClick={()=>canvas.current?.toBlob(b=>{ if(b && canvas.current) saveFile(new File([b],"remix.png",{type:"image/png"})); })}>Save PNG</Button>
    </div>;
}

export default definePlugin({
    name: "RemixRevived",
    description: "Draw on an image attachment with adjustable pen size, color and undo. Save your remix as PNG.",
    authors: [{ name: "MrDiamond and meowabyte", id: 0n }, { name: "HexCord", id: 0n }],
    tags: ["Media"],
    dependencies:["MessageAccessoriesAPI"],
    ...preview("Remix", /\.(png|jpe?g|webp)$/i, 8*1024*1024, View)
});
