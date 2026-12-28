// SPDX-License-Identifier: GPL-3.0-or-later
import { GIFEncoder, applyPalette, quantize } from "gifenc";

export function encoder(width:number,height:number,caption:string) {
    if(!width || !height || !Number.isFinite(width+height)) throw Error();
    const scale=Math.min(1,360/Math.max(width,height));
    const canvas=document.createElement("canvas");
    const top=caption.trim() ? 42 : 0;
    canvas.width=Math.max(1,Math.round(width*scale));
    canvas.height=top+Math.max(1,Math.round(height*scale));
    const ctx=canvas.getContext("2d",{willReadFrequently:true})!;
    const gif=GIFEncoder();
    return {
        frame(source:CanvasImageSource,delay:number){
            const w=canvas.width,h=canvas.height;
            ctx.fillStyle="#fff";ctx.fillRect(0,0,w,h);
            ctx.drawImage(source,0,top,w,h-top);
            if(top) {
                ctx.fillStyle="#111";ctx.font="bold 22px system-ui";ctx.textAlign="center";
                ctx.fillText(caption.slice(0,80),w/2,28,Math.max(1,w-12));
            }
            const pixels=ctx.getImageData(0,0,w,h).data;
            const palette=quantize(pixels,128);
            gif.writeFrame(applyPalette(pixels,palette),w,h,{delay,palette,repeat:0});
        },
        finish(){
            gif.finish();
            return new File([new Uint8Array(gif.bytes())],"result.gif",{type:"image/gif"});
        }
    };
}
