/*
 * Vencord, a Discord client mod
 * Copyright (c) 2026 Vendicated and contributors
 * SPDX-License-Identifier: GPL-3.0-or-later
 */
// HexCord adaptation of TestCord src/testcordplugins/PinterestTool/index.tsx
import definePlugin from "@utils/types";
import { Button } from "@components/Button";
import { TextInput, useState, useRef, useEffect } from "@webpack/common";
import { isPluginEnabled } from "@api/PluginManager";
import { saveFile } from "@utils/web";
export function crop(width: number, height: number, ratio: number, zoom: number, x: number, y: number) {
    const w = Math.min(width, height * ratio) / zoom;
    const h = w / ratio;
    return [(width - w) * x, (height - h) * y, w, h] as const;
}
function Editor() {
    const [query, search] = useState("");
    const [banner, choose] = useState(false);
    const [x, setX] = useState(0.5);
    const [y, setY] = useState(0.5);
    const [zoom, setZoom] = useState(1);
    const [file, pick] = useState<File>();
    const [message, report] = useState("");
    const [image, load] = useState<ImageBitmap>();
    const ref = useRef<HTMLCanvasElement>(null);
    const kind = banner ? "banner" : "avatar";
    useEffect(() => {
        let cancelled = false, bitmap: ImageBitmap | undefined;
        load(undefined);
        if (!file) return;
        if (!["image/jpeg", "image/png", "image/webp"].includes(file.type) || file.size > 8000000) return report("Choose a PNG, JPEG or WebP under 8 MB");
        void createImageBitmap(file).then(result => {
            if (cancelled) return result.close();
            bitmap = result;
            load(result);
            report("");
        }).catch(() => report("Image unavailable"));
        return () => { cancelled = true; bitmap?.close(); };
    }, [file]);
    useEffect(() => {
        const target = ref.current;
        if (!target || !image?.width) return;
        const region = crop(image.width, image.height, target.width / target.height, zoom, x, y);
        target.getContext("2d")?.drawImage(image, ...region, 0, 0, target.width, target.height);
    }, [image, banner, zoom, x, y]);
    return <><label><input type="checkbox" checked={banner} onChange={() => choose(!banner)}/> Banner instead of avatar</label>
        <TextInput value={query} onChange={search} placeholder="Find profile images" aria-label="Pinterest search"/>
        <a target="_blank" rel="noreferrer" href={"https://www.pinterest.com/search/pins/?q=" + encodeURIComponent(query+" discord "+kind)}>Find {kind} on Pinterest</a>
        <p>Save an image you can use and select it here.</p>
        <input aria-label="Profile image" type="file" accept="image/png,image/jpeg,image/webp" onChange={e => pick(e.currentTarget.files?.[0])}/>
        <p role="status">{message}</p>
        {image && <>
            <canvas ref={ref} width={banner ? 1200 : 512} height={banner ? 480 : 512} style={{ width: "100%", maxWidth: 450 }}/>
            <label>Zoom <input type="range" min={1} max={4} step={0.05} value={zoom} onChange={e => setZoom(+e.target.value)}/></label>
            <label>Horizontal <input type="range" min={0} max={1} step={0.01} value={x} onChange={e => setX(+e.target.value)}/></label>
            <label>Vertical <input type="range" min={0} max={1} step={0.01} value={y} onChange={e => setY(+e.target.value)}/></label>
            <Button onClick={() => ref.current?.toBlob(blob => {
                if (blob && isPluginEnabled("PinterestTool")) saveFile(new File([blob], kind + ".png", { type: blob.type }));
            })}>Export {kind} PNG</Button>
        </>}</>;
}

export default definePlugin({
    name: "PinterestTool",
    description: "Find a Pinterest avatar or banner, crop a downloaded image and export a profile-ready PNG.",
    authors: [{ name: "szcx404", id: 0n }, { name: "HexCord", id: 0n }],
    tags: ["Media"],
    settingsAboutComponent: () => isPluginEnabled("PinterestTool") ? <Editor/> : <p>Enable PinterestTool to edit a profile image.</p>
});
