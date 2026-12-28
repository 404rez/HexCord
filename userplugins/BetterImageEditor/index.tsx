// HexCord adaptation of Esharq · src/equicordplugins/betterImageEditor/index.tsx
/*
 * Vencord, a Discord client mod
 * Copyright (c) 2026 Vendicated and contributors
 * SPDX-License-Identifier: GPL-3.0-or-later
 */
import definePlugin from "@utils/types";
import { Button } from "@components/Button";
import { preview, type PreviewProps, useBlob } from "../../prismdock/files11";
import { saveFile } from "@utils/web";
import { showToast, useRef, useState } from "@webpack/common";
function imageMime(file: PreviewProps["file"]) {
    return /png$/i.test(file.filename) ? "image/png" : /webp$/i.test(file.filename) ? "image/webp" : "image/jpeg";
}
function View({ file, data }: PreviewProps) {
    const url = useBlob(data, imageMime(file));
    const ref = useRef<HTMLImageElement>(null);
    const [box, set] = useState([0, 0, 100, 100]);
    const [turn, rotate] = useState(0);
    const [edits, update] = useState<string[]>([]);
    function crop() {
        const img = ref.current;
        if (!img?.naturalWidth) return;
        const [left, top, right, bottom] = box;
        const x = left * img.naturalWidth / 100, y = top * img.naturalHeight / 100;
        const w = Math.round((right - left) * img.naturalWidth / 100);
        const h = Math.round((bottom - top) * img.naturalHeight / 100);
        if (w < 1 || h < 1 || w*h > 4000000) return showToast({ text: "Choose a positive crop up to 4 megapixels." });
        const canvas = document.createElement("canvas");
        canvas.width = turn % 2 ? h : w;
        canvas.height = turn % 2 ? w : h;
        const ctx = canvas.getContext("2d")!;
        ctx.translate(canvas.width/2, canvas.height/2);
        ctx.rotate(turn * Math.PI/2);
        ctx.drawImage(img, x, y, w, h, -w/2, -h/2, w, h);
        update([canvas.toDataURL(), ...edits.slice(0, 2)]);
    }
    return <div>
        {url && <img src={url} alt="Crop preview" ref={ref} style={{ maxHeight: 230, maxWidth: "100%",
            clipPath: "inset(" + [box[1],100-box[2],100-box[3],box[0]].map(v => v + "%").join(" ") + ")" }}/>}
        {["Left","Top","Right","Bottom"].map((label,i) => <label key={label} style={{ display: "block" }}>
            {label} {box[i]}% <input type="range" value={box[i]} min={0} max={100}
                onChange={e => set(box.map((v,j) => i === j ? Number(e.target.value) : v))}/>
        </label>)}
        <Button onClick={() => rotate((turn+1)%4)}>Rotation {turn*90}°</Button>
        <Button onClick={crop}>Render crop</Button>
        {edits.map((url,i) => <div key={i}>
            <img src={url} alt="Rendered crop" style={{ maxHeight: 140, maxWidth: "100%" }}/>
            <Button onClick={async () => saveFile(new File([await (await fetch(url)).blob()], "crop.png", { type: "image/png" }))}>Save PNG</Button>
        </div>)}
    </div>;
}

export default definePlugin({
    name: "BetterImageEditor",
    description: "Crop and rotate an attached image, compare recent edits and save the selected PNG.",
    authors: [{ name: "heart_menace", id: 0n }, { name: "HexCord", id: 0n }],
    tags: ["Media", "Chat"],
    dependencies: ["MessageAccessoriesAPI"],
    ...preview("Edit image", /\.(png|jpe?g|webp)$/i, 12288 * 1024, View)
});
